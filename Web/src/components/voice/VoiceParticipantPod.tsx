"use client";

import {
  HeadphonesIcon,
  MicOffIcon,
  SoundWaveIcon,
} from "@/components/icons/SpatialIcons";
import { LiveVideoView } from "@/components/voice/LiveVideoView";
import {
  FullscreenExpandIcon,
  VolumeMutedIcon,
  VolumeSpeakerIcon,
} from "@/components/voice/VoiceIcons";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type { LiveVideoFeed } from "@/lib/voiceTrackHelpers";
import type { VoiceParticipantStateDto } from "@/types/contracts";

interface VoiceParticipantPodProps {
  readonly participant: VoiceParticipantStateDto;
  readonly isCurrentUser: boolean;
  readonly isSpeaking: boolean;
  readonly volume: number;
  readonly cameraFeed?: LiveVideoFeed;
  readonly screenFeed?: LiveVideoFeed;
  readonly onChangeVolume: (userId: string, volume: number) => void;
  readonly onFocusFeed: (key: string) => void;
}

export function VoiceParticipantPod({
  participant,
  isCurrentUser,
  isSpeaking,
  volume,
  cameraFeed,
  screenFeed,
  onChangeVolume,
  onFocusFeed,
}: VoiceParticipantPodProps) {
  const avatarSrc = resolveMediaUrl(participant.avatarUrl);
  const activeVoice = isSpeaking && !participant.isMuted;

  return (
    <div
      className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-all duration-150 ${
        activeVoice
          ? "border-emerald-300/75 bg-white/14 shadow-[0_8px_26px_rgba(52,211,153,0.2)]"
          : "border-white/14 bg-white/8 hover:border-white/25"
      }`}
    >
      {cameraFeed ? (
        <div className="group relative overflow-hidden rounded-xl border border-white/15 bg-slate-950/80">
          <LiveVideoView
            track={cameraFeed.track}
            mirror={isCurrentUser}
            className="h-32 w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onFocusFeed(cameraFeed.key)}
            title="Развернуть веб-камеру на сцену"
            aria-label={`Развернуть камеру ${participant.displayName}`}
            className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-950/75 text-sky-100 opacity-0 transition-opacity group-hover:opacity-100 hover:text-white"
          >
            <FullscreenExpandIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`relative shrink-0 rounded-full p-0.5 ${
              activeVoice ? "ring-2 ring-emerald-400" : ""
            }`}
          >
            {avatarSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarSrc}
                alt={participant.displayName}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div
                style={{
                  backgroundImage: `linear-gradient(135deg, ${
                    participant.accentColor || "#38bdf8"
                  }, #6366f1)`,
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full font-display text-xs font-bold text-white"
              >
                {computeInitials(participant.displayName)}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-display text-sm font-semibold text-white">
                {participant.displayName}
              </p>
              {isCurrentUser ? (
                <span className="rounded-full bg-sky-400/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sky-200">
                  ВЫ
                </span>
              ) : null}
            </div>
            <p className="truncate text-[11px] text-sky-100/70">
              {participant.isDeafened
                ? "Звук заглушён"
                : participant.isMuted
                  ? "Микрофон выкл."
                  : activeVoice
                    ? "Говорит сейчас"
                    : participant.username
                      ? `@${participant.username}`
                      : "В голосовом эфире"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {participant.isScreenSharing ? (
            <button
              type="button"
              onClick={() => {
                if (screenFeed) onFocusFeed(screenFeed.key);
              }}
              className="rounded-full border border-rose-300/50 bg-rose-500/25 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-100 hover:bg-rose-500/40"
            >
              LIVE
            </button>
          ) : null}

          {participant.isDeafened ? (
            <span
              title="Звук заглушён"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/25 text-amber-200"
            >
              <HeadphonesIcon className="h-3.5 w-3.5" />
            </span>
          ) : participant.isMuted ? (
            <span
              title="Микрофон выключен"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/25 text-rose-200"
            >
              <MicOffIcon className="h-3.5 w-3.5" />
            </span>
          ) : (
            <SoundWaveIcon
              className={`h-4 w-4 ${
                activeVoice ? "text-emerald-300" : "text-sky-200/35"
              }`}
            />
          )}
        </div>
      </div>

      {isCurrentUser ? (
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-[11px] text-sky-200/80">
          <span>Ваш канал</span>
          <span className="text-emerald-300">
            {participant.isMuted ? "Muted" : "100% Opus"}
          </span>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <button
              type="button"
              onClick={() =>
                onChangeVolume(participant.userId, volume === 0 ? 100 : 0)
              }
              className="inline-flex items-center gap-1 text-sky-100/75 hover:text-white"
            >
              {volume === 0 ? (
                <VolumeMutedIcon className="h-3.5 w-3.5 text-rose-300" />
              ) : (
                <VolumeSpeakerIcon className="h-3.5 w-3.5 text-sky-300" />
              )}
              <span>Громкость</span>
            </button>
            <span className={volume > 100 ? "text-amber-300" : "text-sky-300"}>
              {volume}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            value={volume}
            aria-label={`Громкость участника ${participant.displayName}`}
            onChange={(e) =>
              onChangeVolume(participant.userId, Number(e.target.value))
            }
            style={{
              background: `linear-gradient(90deg, #38bdf8 ${
                volume / 2
              }%, rgba(255,255,255,0.16) ${volume / 2}%)`,
            }}
            className="spatial-slider w-full"
          />
        </div>
      )}
    </div>
  );
}
