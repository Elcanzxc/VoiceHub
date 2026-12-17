import type {
  ScreenSharePresetId,
  ServerVoicePresenceDto,
  VoiceParticipantStateDto,
} from "@/types/contracts";

export type VoiceCallStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting";

export interface ActiveVoiceCallInfo {
  readonly serverId: string;
  readonly serverName: string;
  readonly channelId: string;
  readonly channelName: string;
}

export interface VoiceState {
  readonly voicePresenceByServer: Readonly<
    Record<string, readonly VoiceParticipantStateDto[]>
  >;
  readonly activeCall: ActiveVoiceCallInfo | null;
  readonly callStatus: VoiceCallStatus;
  readonly speakingUserIds: readonly string[];
  readonly pingMs: number;
  readonly isMicMuted: boolean;
  readonly isDeafened: boolean;
  readonly isCameraOn: boolean;
  readonly isScreenSharing: boolean;
  readonly screenPreset: ScreenSharePresetId;
  readonly volumesByUser: Readonly<Record<string, number>>;
  readonly streamVolumesByUser: Readonly<Record<string, number>>;
  readonly selectedMicId: string;
  readonly selectedSpeakerId: string;
  readonly selectedCameraId: string;
  readonly noiseSuppression: boolean;
  readonly echoCancellation: boolean;
  readonly autoGainControl: boolean;
  readonly focusedStreamKey: string | null;
  readonly error: string | null;
}

export interface VoiceActions {
  applyServerVoicePresence: (payload: ServerVoicePresenceDto) => void;
  setActiveCall: (
    call: ActiveVoiceCallInfo | null,
    status: VoiceCallStatus
  ) => void;
  setCallStatus: (status: VoiceCallStatus) => void;
  setSpeakingUserIds: (ids: readonly string[]) => void;
  setPingMs: (ms: number) => void;
  setLocalMediaFlags: (flags: {
    readonly isMicMuted?: boolean;
    readonly isDeafened?: boolean;
    readonly isCameraOn?: boolean;
    readonly isScreenSharing?: boolean;
  }) => void;
  setScreenPreset: (preset: ScreenSharePresetId) => void;
  setUserVolume: (userId: string, volume: number) => void;
  setStreamVolume: (userId: string, volume: number) => void;
  setDevicePreference: (
    kind: "mic" | "speaker" | "camera",
    deviceId: string
  ) => void;
  setAudioProcessing: (opts: {
    readonly noiseSuppression?: boolean;
    readonly echoCancellation?: boolean;
    readonly autoGainControl?: boolean;
  }) => void;
  setFocusedStreamKey: (key: string | null) => void;
  setVoiceError: (error: string | null) => void;
  resetVoiceSession: () => void;
}

export type VoiceStore = VoiceState & VoiceActions;
