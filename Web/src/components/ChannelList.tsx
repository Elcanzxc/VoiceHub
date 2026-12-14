"use client";

import { HashIcon, SoundWaveIcon } from "@/components/icons/SpatialIcons";
import { BRAND } from "@/config/brand";
import type { PreviewChannelItem } from "@/types/contracts";

interface ChannelListProps {
  serverName: string;
  channels: readonly PreviewChannelItem[];
  activeChannelId: string;
  onSelectChannel: (channelId: string) => void;
}

export function ChannelList({
  serverName,
  channels,
  activeChannelId,
  onSelectChannel,
}: ChannelListProps) {
  return (
    <header
      aria-label="Навигация по комнатам сервера"
      className="liquid-glass flex min-h-13 flex-wrap items-center justify-between gap-3 rounded-full px-5 py-2"
    >
      <div className="flex items-center gap-3">
        <span className="h-3 w-3 rounded-full bg-gradient-to-br from-sky-300 to-violet-400 shadow-[0_0_12px_rgba(56,189,248,0.75)]" />
        <span className="font-display text-sm font-bold tracking-tight text-white">
          {BRAND.name}
        </span>
        <span className="text-xs text-sky-200/50">/</span>
        <span className="text-xs font-medium text-sky-100/90">{serverName}</span>
      </div>

      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Комнаты">
        {channels.map((channel) => {
          const isActive = channel.id === activeChannelId;
          const isVoice = channel.kind === "voice";
          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => onSelectChannel(channel.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
                isActive
                  ? "bg-gradient-to-r from-sky-400 to-indigo-400 font-semibold text-slate-950 shadow-[0_6px_18px_rgba(56,189,248,0.35)]"
                  : "border border-white/10 bg-white/6 text-sky-100/85 hover:border-white/25 hover:bg-white/14 hover:text-white"
              }`}
            >
              {isVoice ? (
                <SoundWaveIcon className="h-3.5 w-3.5" />
              ) : (
                <HashIcon className="h-3.5 w-3.5" />
              )}
              <span>{channel.name}</span>
              {isVoice && typeof channel.activeCount === "number" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive
                      ? "bg-slate-950/20 text-slate-950"
                      : "bg-sky-400/15 text-sky-200"
                  }`}
                >
                  {channel.activeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="hidden items-center gap-2 md:flex">
        <span className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          RTC 11 мс · Opus
        </span>
      </div>
    </header>
  );
}
