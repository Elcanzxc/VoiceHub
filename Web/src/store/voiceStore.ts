import { create } from "zustand";
import { persist, subscribeWithSelector } from "zustand/middleware";
import type { VoiceStore } from "@/store/voiceStoreTypes";

export const useVoiceStore = create<VoiceStore>()(
  subscribeWithSelector(
    persist(
      (set) => ({
        voicePresenceByServer: {},
        activeCall: null,
        callStatus: "idle",
        speakingUserIds: [],
        pingMs: 12,
        isMicMuted: false,
        isDeafened: false,
        isCameraOn: false,
        isScreenSharing: false,
        screenPreset: "1080p60",
        volumesByUser: {},
        streamVolumesByUser: {},
        selectedMicId: "",
        selectedSpeakerId: "",
        selectedCameraId: "",
        noiseSuppression: true,
        echoCancellation: true,
        autoGainControl: true,
        focusedStreamKey: null,
        error: null,

        applyServerVoicePresence: ({ serverId, participants }) =>
          set((state) => ({
            voicePresenceByServer: {
              ...state.voicePresenceByServer,
              [serverId]: participants,
            },
          })),

        setActiveCall: (activeCall, callStatus) =>
          set({
            activeCall,
            callStatus,
            speakingUserIds: [],
            focusedStreamKey: null,
            error: null,
          }),

        setCallStatus: (callStatus) => set({ callStatus }),

        setSpeakingUserIds: (speakingUserIds) => set({ speakingUserIds }),

        setPingMs: (pingMs) => set({ pingMs }),

        setLocalMediaFlags: (flags) =>
          set((state) => ({
            isMicMuted: flags.isMicMuted ?? state.isMicMuted,
            isDeafened: flags.isDeafened ?? state.isDeafened,
            isCameraOn: flags.isCameraOn ?? state.isCameraOn,
            isScreenSharing: flags.isScreenSharing ?? state.isScreenSharing,
          })),

        setScreenPreset: (screenPreset) => set({ screenPreset }),

        setUserVolume: (userId, volume) =>
          set((state) => ({
            volumesByUser: {
              ...state.volumesByUser,
              [userId]: Math.max(0, Math.min(200, Math.round(volume))),
            },
          })),

        setStreamVolume: (userId, volume) =>
          set((state) => ({
            streamVolumesByUser: {
              ...state.streamVolumesByUser,
              [userId]: Math.max(0, Math.min(200, Math.round(volume))),
            },
          })),

        setDevicePreference: (kind, deviceId) =>
          set((state) => ({
            selectedMicId: kind === "mic" ? deviceId : state.selectedMicId,
            selectedSpeakerId:
              kind === "speaker" ? deviceId : state.selectedSpeakerId,
            selectedCameraId:
              kind === "camera" ? deviceId : state.selectedCameraId,
          })),

        setAudioProcessing: (opts) =>
          set((state) => ({
            noiseSuppression: opts.noiseSuppression ?? state.noiseSuppression,
            echoCancellation: opts.echoCancellation ?? state.echoCancellation,
            autoGainControl: opts.autoGainControl ?? state.autoGainControl,
          })),

        setFocusedStreamKey: (focusedStreamKey) => set({ focusedStreamKey }),

        setVoiceError: (error) => set({ error }),

        resetVoiceSession: () =>
          set({
            voicePresenceByServer: {},
            activeCall: null,
            callStatus: "idle",
            speakingUserIds: [],
            isCameraOn: false,
            isScreenSharing: false,
            focusedStreamKey: null,
            error: null,
          }),
      }),
      {
        name: "voicehub-voice-prefs",
        partialize: (s) => ({
          isMicMuted: s.isMicMuted,
          screenPreset: s.screenPreset,
          volumesByUser: s.volumesByUser,
          streamVolumesByUser: s.streamVolumesByUser,
          selectedMicId: s.selectedMicId,
          selectedSpeakerId: s.selectedSpeakerId,
          selectedCameraId: s.selectedCameraId,
          noiseSuppression: s.noiseSuppression,
          echoCancellation: s.echoCancellation,
          autoGainControl: s.autoGainControl,
        }),
      }
    )
  )
);
