"use client";

import { useRef } from "react";
import { LiveVideoView } from "@/components/voice/LiveVideoView";
import {
  FullscreenExpandIcon,
  VolumeMutedIcon,
  VolumeSpeakerIcon,
} from "@/components/voice/VoiceIcons";
import type { LiveVideoFeed } from "@/lib/voiceTrackHelpers";
import type { ScreenSharePresetId } from "@/types/contracts";

interface VoiceCinemaPlayerProps {
  readonly channelName: string;
  readonly videoFeeds: readonly LiveVideoFeed[];
  readonly focusedStreamKey: string | null;
  readonly screenPreset: ScreenSharePresetId;
  readonly speakingCount: number;
  readonly streamVolumesByUser: Readonly<Record<string, number>>;
  readonly onFocusStream: (key: string | null) => void;
  readonly onChangeStreamVolume: (userId: string, volume: number) => void;
}

const SPECTRUM_BARS = [14, 24, 34, 18, 38, 26, 16, 32, 22, 28, 14, 20];

const PRESET_LABELS: Readonly<Record<ScreenSharePresetId, string>> = {
  "720p30": "720p 30 FPS",
  "1080p60": "1080p 60 FPS",
  "1440p60_detail": "1440p 60 FPS · ТЕКСТ",
};

export function VoiceCinemaPlayer({
  channelName,
  videoFeeds,
  focusedStreamKey,
  screenPreset,
  speakingCount,
  streamVolumesByUser,
  onFocusStream,
  onChangeStreamVolume,
}: VoiceCinemaPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const focusedFeed =
    videoFeeds.find((f) => f.key === focusedStreamKey) ??
    videoFeeds.find((f) => f.kind === "screen") ??
    null;

  const handleToggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void containerRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  if (focusedFeed) {
    const streamVolume = streamVolumesByUser[focusedFeed.userId] ?? 100;
    const showStreamAudioControl =
      !focusedFeed.isLocal && focusedFeed.kind === "screen";

    return (
      <div
        ref={containerRef}
        className="relative flex min-h-60 flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-sky-300/35 bg-slate-950/90"
      >
        <div className="z-10 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-slate-950/85 via-slate-950/45 to-transparent px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {videoFeeds.map((feed) => {
              const isSelected = feed.key === focusedFeed.key;
              return (
                <button
                  key={feed.key}
                  type="button"
                  onClick={() => onFocusStream(feed.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    isSelected
                      ? "border-rose-300/60 bg-rose-500/25 text-white shadow-[0_0_16px_rgba(244,63,94,0.35)]"
                      : "border-white/15 bg-white/10 text-sky-100/80 hover:bg-white/20"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  <span>
                    {feed.kind === "screen" ? "LIVE" : "CAM"} · {feed.displayName}
                  </span>
                </button>
              );
            })}

            {focusedFeed.kind === "camera" ? (
              <button
                type="button"
                onClick={() => onFocusStream(null)}
                className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] text-sky-100 hover:bg-white/20"
              >
                Свернуть в карточку
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            {showStreamAudioControl ? (
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-900/75 px-3 py-1">
                <button
                  type="button"
                  onClick={() =>
                    onChangeStreamVolume(
                      focusedFeed.userId,
                      streamVolume === 0 ? 100 : 0
                    )
                  }
                  aria-label="Переключить звук демонстрации экрана"
                  className="text-sky-200 hover:text-white"
                >
                  {streamVolume === 0 ? (
                    <VolumeMutedIcon className="h-3.5 w-3.5 text-rose-300" />
                  ) : (
                    <VolumeSpeakerIcon className="h-3.5 w-3.5 text-sky-300" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={streamVolume}
                  aria-label={`Громкость стрима ${focusedFeed.displayName}`}
                  onChange={(e) =>
                    onChangeStreamVolume(
                      focusedFeed.userId,
                      Number(e.target.value)
                    )
                  }
                  style={{
                    background: `linear-gradient(90deg, #38bdf8 ${
                      streamVolume / 2
                    }%, rgba(255,255,255,0.18) ${streamVolume / 2}%)`,
                  }}
                  className="spatial-slider w-20"
                />
                <span className="w-9 text-right font-mono text-[10px] text-sky-200">
                  {streamVolume}%
                </span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="На весь экран"
              aria-label="Развернуть трансляцию на весь экран"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-900/75 text-sky-100 hover:border-sky-300/60 hover:text-white"
            >
              <FullscreenExpandIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center px-2 pb-2">
          <LiveVideoView
            track={focusedFeed.track}
            mirror={focusedFeed.kind === "camera" && focusedFeed.isLocal}
            className="max-h-[52vh] w-full rounded-xl object-contain"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-36 flex-col justify-between overflow-hidden rounded-2xl border border-sky-300/25 p-5"
      style={{
        background:
          "linear-gradient(135deg, rgba(30, 27, 75, 0.68) 0%, rgba(15, 23, 42, 0.75) 100%)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-400/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-200">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          {channelName.toUpperCase()} · LIVEKIT OPUS 48 KHZ · {PRESET_LABELS[screenPreset]}
        </span>

        <div className="flex h-8 items-center gap-1" aria-hidden="true">
          {SPECTRUM_BARS.map((height, index) => (
            <span
              key={index}
              style={{
                height: `${speakingCount > 0 ? height : Math.max(8, Math.round(height * 0.45))}px`,
              }}
              className={`w-1 rounded-full transition-all duration-200 ${
                speakingCount > 0
                  ? "bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                  : index % 2 === 0
                    ? "bg-sky-300/65"
                    : "bg-indigo-300/40"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mt-3 max-w-2xl space-y-1">
        <h2 className="font-display text-lg font-bold text-white md:text-xl">
          Голосовой эфир активен — чистая акустика без сжатия
        </h2>
        <p className="text-xs leading-relaxed text-sky-100/80">
          Усиливайте голос любого друга до 200%, включайте веб-камеру или запускайте стрим экрана 60 FPS с отдельным ползунком системного звука игры или браузера.
        </p>
      </div>
    </div>
  );
}
