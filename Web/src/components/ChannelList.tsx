"use client";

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
  const textChannels = channels.filter((channel) => channel.kind === "text");
  const voiceChannels = channels.filter((channel) => channel.kind === "voice");

  return (
    <section
      aria-label="Каналы сервера"
      className="flex h-full w-60 shrink-0 flex-col bg-discord-sidebar"
    >
      <header className="flex h-12 items-center justify-between border-b border-black/30 px-4 shadow-xs">
        <h1 className="truncate text-sm font-semibold text-zinc-100">
          {serverName}
        </h1>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-2 py-3">
        <div>
          <p className="mb-1 px-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Текстовые каналы
          </p>
          <div className="space-y-0.5">
            {textChannels.map((channel) => {
              const isActive = channel.id === activeChannelId;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => onSelectChannel(channel.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    isActive
                      ? "bg-zinc-700/60 font-medium text-white"
                      : "text-zinc-400 hover:bg-zinc-700/35 hover:text-zinc-200"
                  }`}
                >
                  <span className="text-base leading-none text-zinc-400">#</span>
                  <span className="truncate">{channel.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-1 px-2 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
            Голосовые каналы
          </p>
          <div className="space-y-0.5">
            {voiceChannels.map((channel) => {
              const isActive = channel.id === activeChannelId;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => onSelectChannel(channel.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    isActive
                      ? "bg-zinc-700/60 font-medium text-white"
                      : "text-zinc-400 hover:bg-zinc-700/35 hover:text-zinc-200"
                  }`}
                >
                  <span className="text-xs leading-none text-zinc-400">🔊</span>
                  <span className="truncate">{channel.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="flex h-[52px] items-center justify-between bg-discord-panel px-3">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-discord-accent text-xs font-bold text-white">
            VH
            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-discord-panel bg-discord-online" />
          </div>
          <div className="truncate">
            <p className="truncate text-xs font-semibold text-zinc-100">
              Гость
            </p>
            <p className="truncate text-[11px] text-zinc-400">Скелет готов</p>
          </div>
        </div>
      </footer>
    </section>
  );
}
