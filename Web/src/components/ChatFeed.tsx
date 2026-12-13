"use client";

import type { PreviewChannelItem } from "@/types/contracts";

interface ChatFeedProps {
  channel: PreviewChannelItem;
}

export function ChatFeed({ channel }: ChatFeedProps) {
  const isVoice = channel.kind === "voice";

  return (
    <main className="flex h-full flex-1 flex-col bg-discord-stage">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-black/30 px-4 shadow-xs">
        <span className="text-lg text-zinc-400">{isVoice ? "🔊" : "#"}</span>
        <h2 className="text-sm font-semibold text-zinc-100">{channel.name}</h2>
        <span className="ml-2 rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] text-zinc-400">
          Стартовая заглушка
        </span>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center select-text">
        <div className="max-w-md space-y-3 rounded-2xl border border-white/5 bg-discord-sidebar/70 p-6 shadow-lg">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-discord-accent/15 text-xl text-discord-accent">
            {isVoice ? "🎙️" : "💬"}
          </div>
          <h3 className="text-lg font-semibold text-white">
            Добро пожаловать в VoiceHub
          </h3>
          <p className="text-sm leading-relaxed text-zinc-400">
            Базовый каркас монорепозитория (
            <code className="text-zinc-200">Server</code>,{" "}
            <code className="text-zinc-200">Desktop</code>,{" "}
            <code className="text-zinc-200">Web</code>) запущен. Здесь появятся{" "}
            {isVoice
              ? "голосовые комнаты LiveKit и демонстрация экрана."
              : "сообщения реального времени через SignalR."}
          </p>
        </div>
      </div>

      {!isVoice && (
        <div className="shrink-0 px-4 pb-6">
          <div className="flex h-11 items-center rounded-lg bg-discord-input px-4 text-sm text-zinc-500">
            Написать в #{channel.name} (подключим на этапе ChatHub)
          </div>
        </div>
      )}
    </main>
  );
}
