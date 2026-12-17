"use client";

import {
  HeadphonesIcon,
  MicIcon,
  MicOffIcon,
  ScreenShareIcon,
  SettingsSlidersIcon,
} from "@/components/icons/SpatialIcons";
import {
  PhoneHangupIcon,
  VideoCameraIcon,
  VideoCameraOffIcon,
} from "@/components/voice/VoiceIcons";
import type { ScreenSharePresetId } from "@/types/contracts";

interface VoiceControlDockProps {
  readonly isMicMuted: boolean;
  readonly isDeafened: boolean;
  readonly isCameraOn: boolean;
  readonly isScreenSharing: boolean;
  readonly screenPreset: ScreenSharePresetId;
  readonly onToggleMic: () => void;
  readonly onToggleDeafen: () => void;
  readonly onToggleCamera: () => void;
  readonly onToggleScreenShare: () => void;
  readonly onChangePreset: (preset: ScreenSharePresetId) => void;
  readonly onOpenDevices: () => void;
  readonly onLeave: () => void;
}

const PRESETS: readonly { readonly id: ScreenSharePresetId; readonly label: string }[] = [
  { id: "720p30", label: "720p 30" },
  { id: "1080p60", label: "1080p 60" },
  { id: "1440p60_detail", label: "1440p Текст" },
];

export function VoiceControlDock({
  isMicMuted,
  isDeafened,
  isCameraOn,
  isScreenSharing,
  screenPreset,
  onToggleMic,
  onToggleDeafen,
  onToggleCamera,
  onToggleScreenShare,
  onChangePreset,
  onOpenDevices,
  onLeave,
}: VoiceControlDockProps) {
  return (
    <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleMic}
          aria-pressed={isMicMuted}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold transition-all ${
            isMicMuted
              ? "border-rose-400/60 bg-rose-500/25 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.28)]"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          {isMicMuted ? (
            <MicOffIcon className="h-4 w-4" />
          ) : (
            <MicIcon className="h-4 w-4" />
          )}
          <span>{isMicMuted ? "Микрофон выкл." : "Микрофон"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleDeafen}
          aria-pressed={isDeafened}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold transition-all ${
            isDeafened
              ? "border-amber-400/60 bg-amber-500/25 text-amber-100"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          <HeadphonesIcon className="h-4 w-4" />
          <span>{isDeafened ? "Звук выкл." : "Звук"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCamera}
          aria-pressed={isCameraOn}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold transition-all ${
            isCameraOn
              ? "border-emerald-300/60 bg-emerald-400/22 text-emerald-100 shadow-[0_0_18px_rgba(52,211,153,0.25)]"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          {isCameraOn ? (
            <VideoCameraIcon className="h-4 w-4" />
          ) : (
            <VideoCameraOffIcon className="h-4 w-4" />
          )}
          <span>{isCameraOn ? "Камера вкл." : "Камера"}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Качество демонстрации экрана"
          className="hidden items-center gap-1 rounded-full border border-white/15 bg-slate-950/45 p-1 sm:flex"
        >
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={isScreenSharing}
              onClick={() => onChangePreset(preset.id)}
              title={
                isScreenSharing
                  ? "Остановите стрим, чтобы сменить пресет качества"
                  : `Качество стрима: ${preset.label}`
              }
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
                screenPreset === preset.id
                  ? "bg-sky-400/30 text-white"
                  : "text-sky-200/65 hover:text-white disabled:opacity-50"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleScreenShare}
          aria-pressed={isScreenSharing}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-bold transition-all ${
            isScreenSharing
              ? "border-white/45 bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.4)]"
              : "border-sky-300/35 bg-sky-400/18 text-sky-100 hover:bg-sky-400/28"
          }`}
        >
          <ScreenShareIcon className="h-4 w-4" />
          <span>{isScreenSharing ? "Остановить стрим" : "Показать экран"}</span>
        </button>

        <button
          type="button"
          onClick={onOpenDevices}
          title="Микрофон, наушники, камера и шумоподавление"
          aria-label="Открыть настройки аудио и видео устройств"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-sky-100 hover:bg-white/20 hover:text-white"
        >
          <SettingsSlidersIcon className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/55 bg-rose-500/25 px-3.5 py-2 font-display text-xs font-semibold text-rose-100 hover:bg-rose-500/40"
        >
          <PhoneHangupIcon className="h-4 w-4" />
          <span>Выйти</span>
        </button>
      </div>
    </div>
  );
}
