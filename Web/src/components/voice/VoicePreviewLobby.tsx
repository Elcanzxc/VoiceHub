"use client";

import {
  MicIcon,
  MicOffIcon,
  SettingsSlidersIcon,
  SoundWaveIcon,
} from "@/components/icons/SpatialIcons";
import {
  VideoCameraIcon,
  VideoCameraOffIcon,
} from "@/components/voice/VoiceIcons";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type { ActiveVoiceCallInfo, VoiceCallStatus } from "@/store/voiceStoreTypes";
import type { ChannelDto, VoiceParticipantStateDto } from "@/types/contracts";

interface VoicePreviewLobbyProps {
  readonly channel: ChannelDto;
  readonly occupants: readonly VoiceParticipantStateDto[];
  readonly activeCall: ActiveVoiceCallInfo | null;
  readonly callStatus: VoiceCallStatus;
  readonly isMicMuted: boolean;
  readonly isCameraOn: boolean;
  readonly error: string | null;
  readonly onTogglePreJoinMic: () => void;
  readonly onTogglePreJoinCamera: () => void;
  readonly onOpenDevices: () => void;
  readonly onJoinVoice: () => void;
}

export function VoicePreviewLobby({
  channel,
  occupants,
  activeCall,
  callStatus,
  isMicMuted,
  isCameraOn,
  error,
  onTogglePreJoinMic,
  onTogglePreJoinCamera,
  onOpenDevices,
  onJoinVoice,
}: VoicePreviewLobbyProps) {
  const isConnecting = callStatus === "connecting";
  const isInAnotherRoom =
    activeCall !== null && activeCall.channelId !== channel.id;

  return (
    <div className="flex flex-1 flex-col justify-between gap-5 rounded-2xl border border-sky-300/25 bg-gradient-to-br from-indigo-950/65 via-slate-900/70 to-slate-950/80 p-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-sky-300/35 bg-sky-400/15 px-3 py-1 font-mono text-[11px] font-semibold text-sky-200">
            <SoundWaveIcon className="h-3.5 w-3.5 text-sky-300" />
            ПРЕДПРОСМОТР КОМНАТЫ · МИКРОФОН НЕ АКТИВИРОВАН
          </span>
          <span className="font-mono text-xs text-sky-200/75">
            Внутри сейчас: {occupants.length}
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold text-white">
          {channel.name}
        </h1>
        <p className="max-w-xl text-xs leading-relaxed text-sky-100/80 md:text-sm">
          Посмотрите, кто уже сидит в комнате или ведёт стрим экрана, проверьте микрофон с веб-камерой и заходите в голосовой эфир одним нажатием.
        </p>
      </div>

      <div className="space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-sky-200/65">
          {occupants.length > 0
            ? "Сейчас в голосовом канале"
            : "Комната пока свободна — начните эфир первым"}
        </p>

        {occupants.length > 0 ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {occupants.map((person) => {
              const avatarSrc = resolveMediaUrl(person.avatarUrl);
              return (
                <div
                  key={person.userId}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/14 bg-white/8 p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {avatarSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={avatarSrc}
                        alt={person.displayName}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${
                            person.accentColor || "#38bdf8"
                          }, #6366f1)`,
                        }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-white"
                      >
                        {computeInitials(person.displayName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-semibold text-white">
                        {person.displayName}
                      </p>
                      <p className="truncate text-[11px] text-sky-200/70">
                        {person.isScreenSharing
                          ? "Стримит экран"
                          : person.isCameraOn
                            ? "С веб-камерой"
                            : person.isMuted
                              ? "Микрофон выкл."
                              : "В эфире"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {person.isScreenSharing ? (
                      <span className="rounded-full border border-rose-300/50 bg-rose-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-100">
                        LIVE
                      </span>
                    ) : null}
                    {person.isCameraOn ? (
                      <VideoCameraIcon className="h-3.5 w-3.5 text-emerald-300" />
                    ) : null}
                    {person.isMuted ? (
                      <MicOffIcon className="h-3.5 w-3.5 text-rose-300" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-6 text-center text-xs text-sky-200/70">
            Друзья сразу увидят вашу аватарку в списке комнат сверху, как только вы подключитесь.
          </div>
        )}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-400/45 bg-rose-500/18 px-4 py-3 text-xs text-rose-100"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePreJoinMic}
            aria-pressed={!isMicMuted}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold transition-all ${
              isMicMuted
                ? "border-rose-400/50 bg-rose-500/20 text-rose-100"
                : "border-white/20 bg-white/10 text-white hover:bg-white/18"
            }`}
          >
            {isMicMuted ? (
              <MicOffIcon className="h-4 w-4" />
            ) : (
              <MicIcon className="h-4 w-4" />
            )}
            <span>{isMicMuted ? "Войти без микрофона" : "Микрофон включён"}</span>
          </button>

          <button
            type="button"
            onClick={onTogglePreJoinCamera}
            aria-pressed={isCameraOn}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-display text-xs font-semibold transition-all ${
              isCameraOn
                ? "border-emerald-300/55 bg-emerald-400/22 text-emerald-100"
                : "border-white/20 bg-white/10 text-white hover:bg-white/18"
            }`}
          >
            {isCameraOn ? (
              <VideoCameraIcon className="h-4 w-4" />
            ) : (
              <VideoCameraOffIcon className="h-4 w-4" />
            )}
            <span>{isCameraOn ? "Камера при входе" : "Без камеры"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDevices}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 font-display text-xs font-medium text-sky-100 hover:bg-white/18"
          >
            <SettingsSlidersIcon className="h-4 w-4" />
            <span>Устройства</span>
          </button>
        </div>

        <button
          type="button"
          disabled={isConnecting}
          onClick={onJoinVoice}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 px-6 py-2.5 font-display text-xs font-bold text-slate-950 shadow-[0_8px_28px_rgba(56,189,248,0.42)] transition-transform hover:scale-[1.01] disabled:opacity-60"
        >
          <SoundWaveIcon className="h-4 w-4" />
          <span>
            {isConnecting
              ? "Подключаемся..."
              : isInAnotherRoom
                ? `Переключиться в «${channel.name}»`
                : "Подключиться к голосу"}
          </span>
        </button>
      </div>
    </div>
  );
}
