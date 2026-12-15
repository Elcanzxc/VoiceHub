"use client";

import { useState } from "react";
import { HashIcon, SendIcon, SoundWaveIcon } from "@/components/icons/SpatialIcons";
import type { ChannelDto, PreviewChatMessage } from "@/types/contracts";

interface ChatFeedProps {
  readonly channel: ChannelDto;
  readonly messages: readonly PreviewChatMessage[];
  readonly compact: boolean;
  readonly onSendMessage: (text: string) => void;
}

export function ChatFeed({
  channel,
  messages,
  compact,
  onSendMessage,
}: ChatFeedProps) {
  const [draft, setDraft] = useState("");
  const isVoice = channel.kind === "voice";

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    onSendMessage(trimmed);
    setDraft("");
  };

  return (
    <aside
      aria-label={`Чат комнаты ${channel.name}`}
      className={`liquid-glass flex flex-col justify-between rounded-3xl p-4 ${
        compact ? "w-full shrink-0 lg:w-80 xl:w-88" : "min-w-0 flex-1 p-6"
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/12 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-sky-300">
            {isVoice ? (
              <SoundWaveIcon className="h-4 w-4" />
            ) : (
              <HashIcon className="h-4 w-4" />
            )}
          </span>
          <h2 className="font-display text-sm font-bold text-white">
            {isVoice ? "Эфирный чат" : channel.name}
          </h2>
        </div>
        <span className="font-mono text-[11px] text-sky-200/70">
          {messages.length} сообщ.
        </span>
      </div>

      <div className="spatial-scroll my-3 flex-1 space-y-2.5 overflow-y-auto pr-1 select-text">
        {messages.length === 0 ? (
          <div className="liquid-glass-subtle rounded-2xl p-4 text-xs leading-relaxed text-sky-100/75">
            В комнате «{channel.name}» пока тихо. Напиши сообщение ниже (синхронизация чата между друзьями через ChatHub — наш следующий шаг).
          </div>
        ) : (
          messages.map((message) => (
            <article
              key={message.id}
              className="liquid-glass-subtle space-y-1 rounded-2xl px-3.5 py-2.5 transition-colors hover:bg-white/10"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{ color: message.authorColor }}
                  className="font-display text-xs font-semibold"
                >
                  {message.author}
                </span>
                <span className="font-mono text-[10px] text-sky-200/55">
                  {message.timestamp}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-sky-50/90">
                {message.text}
              </p>
            </article>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={`Написать в «${channel.name}»...`}
          aria-label="Текст сообщения"
          className="h-10 min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-sky-200/55 focus:border-sky-300/70 focus:bg-white/14 focus:outline-none select-text"
        />
        <button
          type="submit"
          aria-label="Отправить сообщение"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-[0_4px_16px_rgba(56,189,248,0.35)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          <SendIcon className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
