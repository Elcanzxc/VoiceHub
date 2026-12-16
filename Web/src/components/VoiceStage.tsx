"use client";

import {
  HeadphonesIcon,
  MicIcon,
  MicOffIcon,
  ScreenShareIcon,
  SoundWaveIcon,
} from "@/components/icons/SpatialIcons";
import { resolveMediaUrl } from "@/lib/apiClient";
import type { PreviewParticipant } from "@/types/contracts";

interface VoiceStageProps {
  readonly channelName: string;
  readonly participants: readonly PreviewParticipant[];
  readonly isMicMuted: boolean;
  readonly isDeafened: boolean;
  readonly isScreenSharing: boolean;
  readonly onToggleMic: () => void;
  readonly onToggleDeafen: () => void;
  readonly onToggleScreenShare: () => void;
  readonly onChangeVolume: (participantId: string, volume: number) => void;
}

const SPECTRUM_BARS = [14, 24, 34, 18, 38, 26, 16, 32, 22, 28, 14, 20];

export function VoiceStage({
  channelName,
  participants,
  isMicMuted,
  isDeafened,
  isScreenSharing,
  onToggleMic,
  onToggleDeafen,
  onToggleScreenShare,
  onChangeVolume,
}: VoiceStageProps) {
  return (
    <section
      aria-label="Голосовая сцена и демонстрация экрана"
      className="liquid-glass flex min-w-0 flex-1 flex-col justify-between gap-4 rounded-3xl p-5"
    >
      <div
        className="relative flex min-h-48 flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-sky-300/25 p-5"
        style={{
          background: isScreenSharing
            ? "linear-gradient(135deg, rgba(49, 46, 129, 0.78) 0%, rgba(15, 118, 110, 0.62) 100%)"
            : "linear-gradient(135deg, rgba(30, 27, 75, 0.68) 0%, rgba(15, 23, 42, 0.72) 100%)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-mono text-[11px] font-medium text-white">
            <span
              className={`h-2 w-2 rounded-full ${
                isScreenSharing ? "bg-sky-300" : "bg-emerald-400"
              }`}
            />
            {isScreenSharing
              ? `${channelName.toUpperCase()} · ЭКРАН 1440p 60 FPS`
              : `${channelName.toUpperCase()} · ACOUSTIC STAGE`}
          </span>

          <div className="flex h-9 items-center gap-1" aria-hidden="true">
            {SPECTRUM_BARS.map((height, index) => (
              <span
                key={index}
                style={{ height: `${height}px` }}
                className={`w-1 rounded-full transition-all duration-200 ${
                  isScreenSharing || index % 2 === 0
                    ? "bg-sky-300/90"
                    : "bg-indigo-300/50"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="max-w-xl space-y-1.5">
          <h1 className="font-display text-xl font-bold text-white md:text-2xl">
            {isScreenSharing
              ? "Оптическое стекло + живая акустика комнаты"
              : "Спокойное голосовое пространство для своей компании"}
          </h1>
          <p className="text-xs leading-relaxed text-sky-100/85 md:text-sm">
            Участники сервера подгружены из твоей базы SQLite со своими аватарками и никнеймами. Регулируй громкость каждого от 0% до 200% прямо на карточке.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {participants.map((person) => {
          const avatarSrc = resolveMediaUrl(person.avatarUrl);
          return (
            <div
              key={person.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-all duration-150 ${
                person.isSpeaking
                  ? "border-sky-300/70 bg-white/14 shadow-[0_8px_24px_rgba(56,189,248,0.18)]"
                  : "border-white/14 bg-white/7 hover:border-white/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <div className="relative shrink-0">
                    {avatarSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={avatarSrc}
                        alt={person.name}
                        className="h-9 w-9 rounded-full object-cover shadow-sm"
                      />
                    ) : (
                      <div
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${person.avatarFrom}, ${person.avatarTo})`,
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold text-white shadow-sm"
                      >
                        {person.initials}
                      </div>
                    )}
                    <span
                      className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#0e1930] ${
                        person.isOnline ? "bg-emerald-400" : "bg-slate-500"
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-white">
                      {person.name}
                    </p>
                    <p className="truncate text-[11px] text-sky-100/70">
                      {person.status}
                    </p>
                  </div>
                </div>
                <SoundWaveIcon
                  className={`h-4 w-4 shrink-0 ${
                    person.isSpeaking ? "text-emerald-300" : "text-sky-200/35"
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-sky-100/70">{person.pingMs} мс</span>
                  <span className="text-sky-300">{person.volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={person.volume}
                  aria-label={`Громкость участника ${person.name}`}
                  onChange={(event) =>
                    onChangeVolume(person.id, Number(event.target.value))
                  }
                  style={{
                    background: `linear-gradient(90deg, #38bdf8 ${
                      person.volume / 2
                    }%, rgba(255,255,255,0.16) ${person.volume / 2}%)`,
                  }}
                  className="spatial-slider w-full"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onToggleMic}
          aria-pressed={isMicMuted}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
            isMicMuted
              ? "border-rose-400/60 bg-rose-500/25 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.28)]"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          {isMicMuted ? (
            <MicOffIcon className="h-4 w-4" />
          ) : (
            <MicIcon className="h-4 w-4" />
          )}
          <span>{isMicMuted ? "Микрофон выкл." : "Микрофон: Чистый"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleDeafen}
          aria-pressed={isDeafened}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
            isDeafened
              ? "border-amber-400/60 bg-amber-500/25 text-amber-100"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          <HeadphonesIcon className="h-4 w-4" />
          <span>{isDeafened ? "Звук заглушён" : "Звук: Spatial"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          aria-pressed={isScreenSharing}
          className={`inline-flex items-center gap-2 rounded-full border px-5 py-2 font-display text-xs font-bold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
            isScreenSharing
              ? "border-white/40 bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.4)]"
              : "border-white/20 bg-white/12 text-white hover:bg-white/20"
          }`}
        >
          <ScreenShareIcon className="h-4 w-4" />
          <span>{isScreenSharing ? "Стрим 60 FPS в эфире" : "Показать экран"}</span>
        </button>
      </div>
    </section>
  );
}
