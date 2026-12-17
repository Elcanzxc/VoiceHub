"use client";

import { useMemo, useState } from "react";
import { VoiceCinemaPlayer } from "@/components/voice/VoiceCinemaPlayer";
import { VoiceControlDock } from "@/components/voice/VoiceControlDock";
import { VoiceDeviceModal } from "@/components/voice/VoiceDeviceModal";
import { VoiceParticipantPod } from "@/components/voice/VoiceParticipantPod";
import { VoicePreviewLobby } from "@/components/voice/VoicePreviewLobby";
import type { VoiceRoomController } from "@/hooks/useVoiceRoom";
import { useVoiceStore } from "@/store/voiceStore";
import type {
  ChannelDto,
  ServerDetailsDto,
  UserProfileDto,
  VoiceParticipantStateDto,
} from "@/types/contracts";

interface VoiceStageProps {
  readonly server: ServerDetailsDto;
  readonly channel: ChannelDto;
  readonly currentUser: UserProfileDto;
  readonly voice: VoiceRoomController;
}

export function VoiceStage({
  server,
  channel,
  currentUser,
  voice,
}: VoiceStageProps) {
  const [isDevicesOpen, setIsDevicesOpen] = useState(false);

  const serverPresence = useVoiceStore(
    (s) => s.voicePresenceByServer[server.id]
  );
  const activeCall = useVoiceStore((s) => s.activeCall);
  const callStatus = useVoiceStore((s) => s.callStatus);
  const speakingUserIds = useVoiceStore((s) => s.speakingUserIds);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const isDeafened = useVoiceStore((s) => s.isDeafened);
  const isCameraOn = useVoiceStore((s) => s.isCameraOn);
  const isScreenSharing = useVoiceStore((s) => s.isScreenSharing);
  const screenPreset = useVoiceStore((s) => s.screenPreset);
  const volumesByUser = useVoiceStore((s) => s.volumesByUser);
  const streamVolumesByUser = useVoiceStore((s) => s.streamVolumesByUser);
  const focusedStreamKey = useVoiceStore((s) => s.focusedStreamKey);
  const error = useVoiceStore((s) => s.error);

  const setUserVolume = useVoiceStore((s) => s.setUserVolume);
  const setStreamVolume = useVoiceStore((s) => s.setStreamVolume);
  const setScreenPreset = useVoiceStore((s) => s.setScreenPreset);
  const setFocusedStreamKey = useVoiceStore((s) => s.setFocusedStreamKey);

  const isConnectedHere =
    activeCall?.channelId === channel.id &&
    (callStatus === "connected" || callStatus === "reconnecting");

  const occupants: readonly VoiceParticipantStateDto[] = useMemo(() => {
    const raw = (serverPresence ?? []).filter((p) => p.channelId === channel.id);
    if (!isConnectedHere) {
      return raw;
    }

    const mapped = raw.map((person) =>
      person.userId === currentUser.id
        ? {
            ...person,
            isMuted: isMicMuted || isDeafened,
            isDeafened,
            isCameraOn,
            isScreenSharing,
          }
        : person
    );

    if (!mapped.some((p) => p.userId === currentUser.id)) {
      return [
        {
          userId: currentUser.id,
          serverId: server.id,
          channelId: channel.id,
          displayName: currentUser.displayName,
          username: currentUser.username,
          avatarUrl: currentUser.avatarUrl,
          accentColor: currentUser.accentColor,
          isMuted: isMicMuted || isDeafened,
          isDeafened,
          isCameraOn,
          isScreenSharing,
          joinedAtUtc: new Date().toISOString(),
        },
        ...mapped,
      ];
    }
    return mapped;
  }, [
    serverPresence,
    channel.id,
    isConnectedHere,
    currentUser,
    server.id,
    isMicMuted,
    isDeafened,
    isCameraOn,
    isScreenSharing,
  ]);

  const speakingSet = useMemo(
    () => new Set(speakingUserIds),
    [speakingUserIds]
  );

  return (
    <section
      aria-label="Голосовая сцена и демонстрация экрана"
      className="liquid-glass flex min-w-0 flex-1 flex-col justify-between gap-4 overflow-y-auto rounded-3xl p-5"
    >
      {!isConnectedHere ? (
        <VoicePreviewLobby
          channel={channel}
          occupants={occupants}
          activeCall={activeCall}
          callStatus={callStatus}
          isMicMuted={isMicMuted}
          isCameraOn={isCameraOn}
          error={error}
          onTogglePreJoinMic={() => void voice.toggleMic()}
          onTogglePreJoinCamera={() => void voice.toggleCamera()}
          onOpenDevices={() => setIsDevicesOpen(true)}
          onJoinVoice={() => void voice.joinRoom(server, channel)}
        />
      ) : (
        <>
          <VoiceCinemaPlayer
            channelName={channel.name}
            videoFeeds={voice.videoFeeds}
            focusedStreamKey={focusedStreamKey}
            screenPreset={screenPreset}
            speakingCount={speakingUserIds.length}
            streamVolumesByUser={streamVolumesByUser}
            onFocusStream={setFocusedStreamKey}
            onChangeStreamVolume={setStreamVolume}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {occupants.map((person) => {
              const cameraFeed = voice.videoFeeds.find(
                (f) => f.userId === person.userId && f.kind === "camera"
              );
              const screenFeed = voice.videoFeeds.find(
                (f) => f.userId === person.userId && f.kind === "screen"
              );
              return (
                <VoiceParticipantPod
                  key={person.userId}
                  participant={person}
                  isCurrentUser={person.userId === currentUser.id}
                  isSpeaking={speakingSet.has(person.userId)}
                  volume={volumesByUser[person.userId] ?? 100}
                  cameraFeed={cameraFeed}
                  screenFeed={screenFeed}
                  onChangeVolume={setUserVolume}
                  onFocusFeed={(key) => setFocusedStreamKey(key)}
                />
              );
            })}
          </div>

          <VoiceControlDock
            isMicMuted={isMicMuted}
            isDeafened={isDeafened}
            isCameraOn={isCameraOn}
            isScreenSharing={isScreenSharing}
            screenPreset={screenPreset}
            onToggleMic={() => void voice.toggleMic()}
            onToggleDeafen={() => void voice.toggleDeafen()}
            onToggleCamera={() => void voice.toggleCamera()}
            onToggleScreenShare={() => void voice.toggleScreenShare()}
            onChangePreset={setScreenPreset}
            onOpenDevices={() => setIsDevicesOpen(true)}
            onLeave={() => void voice.leaveRoom()}
          />
        </>
      )}

      {isDevicesOpen ? (
        <VoiceDeviceModal
          onSwitchDevice={voice.switchMediaDevice}
          onClose={() => setIsDevicesOpen(false)}
        />
      ) : null}
    </section>
  );
}
