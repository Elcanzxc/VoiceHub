"use client";

import {
  MicIcon,
  MicOffIcon,
  SoundWaveIcon,
} from "@/components/icons/SpatialIcons";
import { PhoneHangupIcon } from "@/components/voice/VoiceIcons";
import type { ActiveVoiceCallInfo, VoiceCallStatus } from "@/store/voiceStoreTypes";

interface ActiveCallMiniBarProps {
  readonly activeCall: ActiveVoiceCallInfo;
  readonly callStatus: VoiceCallStatus;
  readonly isMicMuted: boolean;
  readonly onReturnToStage: () => void;
  readonly onToggleMic: () => void;
  readonly onLeaveCall: () => void;
}

export function ActiveCallMiniBar({
  activeCall,
  callStatus,
  isMicMuted,
  onReturnToStage,
  onToggleMic,
  onLeaveCall,
}: ActiveCallMiniBarProps) {
  return (
    <div
      role="status"
      aria-label="Активный голосовой эфир"
      className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-full border-emerald-400/35 px-4 py-1.5"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
          <SoundWaveIcon className="h-3.5 w-3.5" />
        </span>
        <div className="text-xs">
          <span className="font-display font-bold text-emerald-300">
            {callStatus === "connected" ? "В ЭФИРЕ" : "ПОДКЛЮЧЕНИЕ..."}
          </span>
          <span className="mx-1.5 text-sky-200/50">·</span>
          <span className="font-medium text-white">
            {activeCall.serverName} / {activeCall.channelName}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReturnToStage}
          className="rounded-full border border-sky-300/35 bg-sky-400/18 px-3 py-1 font-display text-xs font-semibold text-sky-100 hover:bg-sky-400/28"
        >
          Открыть сцену
        </button>

        <button
          type="button"
          onClick={onToggleMic}
          aria-label={isMicMuted ? "Включить микрофон" : "Выключить микрофон"}
          className={`flex h-7 w-7 items-center justify-center rounded-full border ${
            isMicMuted
              ? "border-rose-400/50 bg-rose-500/25 text-rose-100"
              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          {isMicMuted ? (
            <MicOffIcon className="h-3.5 w-3.5" />
          ) : (
            <MicIcon className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onLeaveCall}
          title="Отключиться от голоса"
          aria-label="Отключиться от голосовой комнаты"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-400/45 bg-rose-500/25 text-rose-100 hover:bg-rose-500/40"
        >
          <PhoneHangupIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
