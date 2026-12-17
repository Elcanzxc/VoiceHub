import {
  Participant,
  RemoteAudioTrack,
  Room,
  Track,
  type ScreenShareCaptureOptions,
  type VideoTrack,
} from "livekit-client";
import type { VoiceState } from "@/store/voiceStoreTypes";
import type { ScreenSharePresetId } from "@/types/contracts";

export interface LiveVideoFeed {
  readonly key: string;
  readonly userId: string;
  readonly displayName: string;
  readonly kind: "screen" | "camera";
  readonly isLocal: boolean;
  readonly track: VideoTrack;
}

export function buildScreenCaptureOptions(
  preset: ScreenSharePresetId
): ScreenShareCaptureOptions {
  if (preset === "720p30") {
    return {
      audio: true,
      systemAudio: "include",
      contentHint: "motion",
      resolution: { width: 1280, height: 720, frameRate: 30 },
    };
  }
  if (preset === "1440p60_detail") {
    return {
      audio: true,
      systemAudio: "include",
      contentHint: "detail",
      resolution: { width: 2560, height: 1440, frameRate: 60 },
    };
  }
  return {
    audio: true,
    systemAudio: "include",
    contentHint: "motion",
    resolution: { width: 1920, height: 1080, frameRate: 60 },
  };
}

export function collectRoomVideoFeeds(room: Room | null): readonly LiveVideoFeed[] {
  if (!room) {
    return [];
  }

  const list: LiveVideoFeed[] = [];
  const collectFrom = (p: Participant, isLocal: boolean) => {
    for (const pub of p.videoTrackPublications.values()) {
      if (!pub.track || pub.isMuted) {
        continue;
      }
      const kind = pub.source === Track.Source.ScreenShare ? "screen" : "camera";
      list.push({
        key: `${p.identity}:${kind}`,
        userId: p.identity,
        displayName: p.name || p.identity,
        kind,
        isLocal,
        track: pub.track as VideoTrack,
      });
    }
  };

  collectFrom(room.localParticipant, true);
  for (const remote of room.remoteParticipants.values()) {
    collectFrom(remote, false);
  }
  return list;
}

export function applyRemoteRoomAudioGains(room: Room | null, state: VoiceState): void {
  if (!room) {
    return;
  }
  for (const remote of room.remoteParticipants.values()) {
    for (const pub of remote.audioTrackPublications.values()) {
      if (pub.track instanceof RemoteAudioTrack) {
        if (state.isDeafened) {
          pub.track.setVolume(0);
        } else if (pub.source === Track.Source.ScreenShareAudio) {
          const pct = state.streamVolumesByUser[remote.identity] ?? 100;
          pub.track.setVolume(pct / 100);
        } else {
          const pct = state.volumesByUser[remote.identity] ?? 100;
          pub.track.setVolume(pct / 100);
        }
      }
    }
  }
}
