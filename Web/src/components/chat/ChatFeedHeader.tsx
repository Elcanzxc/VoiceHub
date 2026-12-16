"use client";

import { PinIcon } from "@/components/chat/ChatReactionIcons";
import { HashIcon, SoundWaveIcon } from "@/components/icons/SpatialIcons";
import type { HubConnectionStatus } from "@/store/chatStore";
import type { ChannelDto } from "@/types/contracts";

interface ChatFeedHeaderProps {
  readonly channel: ChannelDto;
  readonly connectionStatus: HubConnectionStatus;
  readonly pinsCount: number;
  readonly onlineCount: number;
  readonly onOpenPins: () => void;
}

export function ChatFeedHeader({
  channel,
  connectionStatus,
  pinsCount,
  onlineCount,
  onOpenPins,
}: ChatFeedHeaderProps) {
  const isVoice = channel.kind === "voice";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3">
      <div className="flex items-center gap-2">
        <span className="text-sky-300">
          {isVoice ? (
            <SoundWaveIcon className="h-4 w-4" />
          ) : (
            <HashIcon className="h-4 w-4" />
          )}
        </span>
        <h2 className="font-display text-sm font-bold text-white">
          {isVoice ? `Эфирный чат · ${channel.name}` : channel.name}
        </h2>
        <span
          title={
            connectionStatus === "connected"
              ? "Живое соединение SignalR активно"
              : "Подключение к живому чату..."
          }
          className={`h-2 w-2 rounded-full ${
            connectionStatus === "connected"
              ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
              : "animate-pulse bg-amber-400"
          }`}
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenPins}
          title="Закреплённые сообщения комнаты"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/7 px-2.5 py-1 text-[11px] font-medium text-sky-100 transition-colors hover:border-amber-300/40 hover:bg-white/14"
        >
          <PinIcon className="h-3 w-3 text-amber-300" />
          <span>{pinsCount}</span>
        </button>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {onlineCount} в сети
        </span>
      </div>
    </div>
  );
}
