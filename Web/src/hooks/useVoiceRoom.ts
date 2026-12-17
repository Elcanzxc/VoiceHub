"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioPresets, Room, RoomEvent, Track, VideoPresets } from "livekit-client";
import { useVoicePresenceHub } from "@/hooks/useVoicePresenceHub";
import { playSpatialCue } from "@/lib/spatialSoundSynth";
import { voiceApi } from "@/lib/voiceApi";
import {
  applyRemoteRoomAudioGains,
  buildScreenCaptureOptions,
  collectRoomVideoFeeds,
  type LiveVideoFeed,
} from "@/lib/voiceTrackHelpers";
import { useVoiceStore } from "@/store/voiceStore";
import type { ChannelDto, ScreenSharePresetId, ServerDetailsDto } from "@/types/contracts";

export type { LiveVideoFeed };

export interface VoiceRoomController {
  readonly videoFeeds: readonly LiveVideoFeed[];
  joinRoom: (server: ServerDetailsDto, channel: ChannelDto) => Promise<void>;
  leaveRoom: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleDeafen: () => Promise<void>;
  toggleCamera: () => Promise<void>;
  toggleScreenShare: (presetOverride?: ScreenSharePresetId) => Promise<void>;
  switchMediaDevice: (kind: "audioinput" | "audiooutput" | "videoinput", deviceId: string) => Promise<void>;
}

export function useVoiceRoom(options: {
  readonly token: string | null;
  readonly enabled: boolean;
}): VoiceRoomController {
  const { token, enabled } = options;
  const presenceSignal = useVoicePresenceHub({ token, enabled });
  const roomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const [videoFeeds, setVideoFeeds] = useState<readonly LiveVideoFeed[]>([]);

  const volumesByUser = useVoiceStore((s) => s.volumesByUser);
  const streamVolumesByUser = useVoiceStore((s) => s.streamVolumesByUser);
  const isDeafened = useVoiceStore((s) => s.isDeafened);

  const syncSignalPresence = useCallback(() => {
    const st = useVoiceStore.getState();
    if (!st.activeCall) return;
    void presenceSignal.reportVoiceState({
      channelId: st.activeCall.channelId,
      isMuted: st.isMicMuted || st.isDeafened,
      isDeafened: st.isDeafened,
      isCameraOn: st.isCameraOn,
      isScreenSharing: st.isScreenSharing,
    });
  }, [presenceSignal]);

  const rebuildVideoFeeds = useCallback(() => {
    setVideoFeeds(collectRoomVideoFeeds(roomRef.current));
  }, []);

  const syncAudioGains = useCallback(() => {
    applyRemoteRoomAudioGains(roomRef.current, useVoiceStore.getState());
  }, []);

  useEffect(() => {
    syncAudioGains();
  }, [volumesByUser, streamVolumesByUser, isDeafened, syncAudioGains]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const el = document.createElement("div");
    el.style.display = "none";
    document.body.appendChild(el);
    audioContainerRef.current = el;
    return () => {
      void roomRef.current?.disconnect().catch(() => {});
      roomRef.current = null;
      el.remove();
      audioContainerRef.current = null;
    };
  }, []);

  const leaveRoom = useCallback(async () => {
    const existing = roomRef.current;
    roomRef.current = null;
    if (existing) await existing.disconnect().catch(() => {});
    if (audioContainerRef.current) audioContainerRef.current.innerHTML = "";
    setVideoFeeds([]);
    useVoiceStore.getState().setActiveCall(null, "idle");
    useVoiceStore.getState().setLocalMediaFlags({ isCameraOn: false, isScreenSharing: false });
    await presenceSignal.reportVoiceLeave();
    playSpatialCue("leave", useVoiceStore.getState().isDeafened);
  }, [presenceSignal]);

  const joinRoom = useCallback(
    async (server: ServerDetailsDto, channel: ChannelDto) => {
      if (!token) return;
      if (roomRef.current) {
        await roomRef.current.disconnect().catch(() => {});
        roomRef.current = null;
      }

      const store = useVoiceStore.getState();
      store.setActiveCall(
        { serverId: server.id, serverName: server.name, channelId: channel.id, channelName: channel.name },
        "connecting"
      );

      try {
        const issued = await voiceApi.issueVoiceToken(token, channel.id);
        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
          webAudioMix: true,
          audioCaptureDefaults: {
            deviceId: store.selectedMicId || undefined,
            echoCancellation: store.echoCancellation,
            noiseSuppression: store.noiseSuppression,
            autoGainControl: store.autoGainControl,
          },
          videoCaptureDefaults: {
            deviceId: store.selectedCameraId || undefined,
            resolution: VideoPresets.h720.resolution,
          },
          publishDefaults: { audioPreset: AudioPresets.speech },
        });

        roomRef.current = room;
        const onLocalTrackChanged = () => {
          const lp = room.localParticipant;
          useVoiceStore.getState().setLocalMediaFlags({
            isCameraOn: lp.isCameraEnabled,
            isScreenSharing: lp.isScreenShareEnabled,
          });
          rebuildVideoFeeds();
          syncSignalPresence();
        };

        room
          .on(RoomEvent.TrackSubscribed, (track) => {
            if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
              audioContainerRef.current.appendChild(track.attach());
              syncAudioGains();
            }
            rebuildVideoFeeds();
          })
          .on(RoomEvent.TrackUnsubscribed, (track) => {
            track.detach().forEach((el) => el.remove());
            rebuildVideoFeeds();
          })
          .on(RoomEvent.TrackMuted, rebuildVideoFeeds)
          .on(RoomEvent.TrackUnmuted, rebuildVideoFeeds)
          .on(RoomEvent.LocalTrackPublished, onLocalTrackChanged)
          .on(RoomEvent.LocalTrackUnpublished, onLocalTrackChanged)
          .on(RoomEvent.ParticipantConnected, () => playSpatialCue("join", useVoiceStore.getState().isDeafened))
          .on(RoomEvent.ParticipantDisconnected, () => {
            playSpatialCue("leave", useVoiceStore.getState().isDeafened);
            rebuildVideoFeeds();
          })
          .on(RoomEvent.ActiveSpeakersChanged, (speakers) =>
            useVoiceStore.getState().setSpeakingUserIds(speakers.map((s) => s.identity))
          )
          .on(RoomEvent.Reconnecting, () => useVoiceStore.getState().setCallStatus("reconnecting"))
          .on(RoomEvent.Reconnected, () => {
            useVoiceStore.getState().setCallStatus("connected");
            syncSignalPresence();
          })
          .on(RoomEvent.Disconnected, () => {
            if (roomRef.current === room) {
              roomRef.current = null;
              setVideoFeeds([]);
              useVoiceStore.getState().setActiveCall(null, "idle");
              void presenceSignal.reportVoiceLeave();
            }
          });

        await room.connect(issued.wsUrl, issued.token);
        if (store.selectedSpeakerId) {
          await room.switchActiveDevice("audiooutput", store.selectedSpeakerId).catch(() => {});
        }
        if (!store.isMicMuted && !store.isDeafened) {
          await room.localParticipant.setMicrophoneEnabled(true).catch(() => {
            useVoiceStore.getState().setLocalMediaFlags({ isMicMuted: true });
          });
        }
        if (store.isCameraOn) {
          await room.localParticipant.setCameraEnabled(true).catch(() => {
            useVoiceStore.getState().setLocalMediaFlags({ isCameraOn: false });
          });
        }

        useVoiceStore.getState().setCallStatus("connected");
        syncAudioGains();
        rebuildVideoFeeds();
        syncSignalPresence();
        playSpatialCue("join", store.isDeafened);
      } catch (err) {
        roomRef.current = null;
        useVoiceStore.getState().setActiveCall(null, "idle");
        useVoiceStore.getState().setVoiceError(
          err instanceof Error && !err.message.includes("Failed to fetch")
            ? err.message
            : "Медиа-сервер LiveKit недоступен. Запустите контейнер командой: docker compose up -d"
        );
      }
    },
    [token, presenceSignal, rebuildVideoFeeds, syncAudioGains, syncSignalPresence]
  );

  const toggleMic = useCallback(async () => {
    const st = useVoiceStore.getState();
    const nextMuted = !st.isMicMuted;
    st.setLocalMediaFlags({ isMicMuted: nextMuted, isDeafened: nextMuted ? st.isDeafened : false });
    playSpatialCue(nextMuted ? "mute" : "unmute", st.isDeafened);
    if (roomRef.current) {
      await roomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted).catch(() => {
        st.setLocalMediaFlags({ isMicMuted: true });
      });
      syncSignalPresence();
    }
  }, [syncSignalPresence]);

  const toggleDeafen = useCallback(async () => {
    const st = useVoiceStore.getState();
    const nextDeafened = !st.isDeafened;
    st.setLocalMediaFlags({ isDeafened: nextDeafened });
    playSpatialCue(nextDeafened ? "mute" : "unmute", false);
    if (roomRef.current) {
      await roomRef.current.localParticipant.setMicrophoneEnabled(!nextDeafened && !st.isMicMuted).catch(() => {});
      syncAudioGains();
      syncSignalPresence();
    }
  }, [syncAudioGains, syncSignalPresence]);

  const toggleCamera = useCallback(async () => {
    const st = useVoiceStore.getState();
    const nextCam = !st.isCameraOn;
    st.setLocalMediaFlags({ isCameraOn: nextCam });
    if (roomRef.current) {
      await roomRef.current.localParticipant
        .setCameraEnabled(nextCam, { deviceId: st.selectedCameraId || undefined })
        .catch(() => st.setLocalMediaFlags({ isCameraOn: false }));
      rebuildVideoFeeds();
      syncSignalPresence();
    }
  }, [rebuildVideoFeeds, syncSignalPresence]);

  const toggleScreenShare = useCallback(
    async (presetOverride?: ScreenSharePresetId) => {
      const room = roomRef.current;
      if (!room) return;
      const st = useVoiceStore.getState();
      if (presetOverride) st.setScreenPreset(presetOverride);
      const preset = presetOverride ?? st.screenPreset;
      const nextSharing = !room.localParticipant.isScreenShareEnabled;
      try {
        await room.localParticipant.setScreenShareEnabled(
          nextSharing,
          nextSharing ? buildScreenCaptureOptions(preset) : undefined
        );
        st.setLocalMediaFlags({ isScreenSharing: nextSharing });
        if (nextSharing) playSpatialCue("stream", st.isDeafened);
        rebuildVideoFeeds();
        syncSignalPresence();
      } catch {
        st.setLocalMediaFlags({ isScreenSharing: room.localParticipant.isScreenShareEnabled });
      }
    },
    [rebuildVideoFeeds, syncSignalPresence]
  );

  const switchMediaDevice = useCallback(
    async (kind: "audioinput" | "audiooutput" | "videoinput", deviceId: string) => {
      const prefKind = kind === "audioinput" ? "mic" : kind === "audiooutput" ? "speaker" : "camera";
      useVoiceStore.getState().setDevicePreference(prefKind, deviceId);
      if (roomRef.current && deviceId) {
        await roomRef.current.switchActiveDevice(kind, deviceId, false).catch(() => {});
      }
    },
    []
  );

  return { videoFeeds, joinRoom, leaveRoom, toggleMic, toggleDeafen, toggleCamera, toggleScreenShare, switchMediaDevice };
}
