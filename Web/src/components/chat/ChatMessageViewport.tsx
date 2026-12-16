"use client";

import { Fragment, type RefObject } from "react";
import { ChatMessageItem } from "@/components/chat/ChatMessageItem";
import type { ChatMessageDto, ChatReactionKey } from "@/types/contracts";

interface ChatMessageViewportProps {
  readonly scrollRef: RefObject<HTMLDivElement | null>;
  readonly channelName: string;
  readonly messages: readonly ChatMessageDto[];
  readonly hasMore: boolean;
  readonly isLoadingInitial: boolean;
  readonly isLoadingOlder: boolean;
  readonly onlineSet: ReadonlySet<string>;
  readonly currentUserId: string;
  readonly canModerate: boolean;
  readonly highlightedId: string | null;
  readonly onScroll: () => void;
  readonly onLoadOlder: () => void;
  readonly onReply: (msg: ChatMessageDto) => void;
  readonly onEdit: (msg: ChatMessageDto) => void;
  readonly onDelete: (messageId: string) => void;
  readonly onToggleReaction: (messageId: string, key: ChatReactionKey) => void;
  readonly onTogglePin: (messageId: string) => void;
  readonly onOpenLightbox: (url: string, name: string) => void;
  readonly onOpenAuthorProfile: (authorId: string) => void;
  readonly onJumpToMessage: (messageId: string) => void;
}

export function ChatMessageViewport({
  scrollRef,
  channelName,
  messages,
  hasMore,
  isLoadingInitial,
  isLoadingOlder,
  onlineSet,
  currentUserId,
  canModerate,
  highlightedId,
  onScroll,
  onLoadOlder,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onTogglePin,
  onOpenLightbox,
  onOpenAuthorProfile,
  onJumpToMessage,
}: ChatMessageViewportProps) {
  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="spatial-scroll relative my-2.5 flex-1 space-y-1 overflow-y-auto pr-1 select-text"
    >
      {hasMore ? (
        <div className="py-1.5 text-center">
          <button
            type="button"
            disabled={isLoadingOlder}
            onClick={onLoadOlder}
            className="rounded-full border border-white/15 bg-white/8 px-3.5 py-1 text-[11px] text-sky-200 hover:bg-white/15 disabled:opacity-50"
          >
            {isLoadingOlder ? "Загружаем..." : "Загрузить ранние сообщения"}
          </button>
        </div>
      ) : null}

      {isLoadingInitial && messages.length === 0 ? (
        <div className="py-8 text-center text-xs text-sky-200/70">
          Загружаем переписку...
        </div>
      ) : messages.length === 0 ? (
        <div className="liquid-glass-subtle mt-2 rounded-2xl p-4 text-xs leading-relaxed text-sky-100/75">
          В комнате «{channelName}» пока нет сообщений. Напиши первым или вставь скриншот / видео через Ctrl+V!
        </div>
      ) : (
        messages.map((msg, idx) => {
          const prev = idx > 0 ? messages[idx - 1] : null;
          const dateLabel = getDateDividerLabel(prev?.createdAtUtc, msg.createdAtUtc);
          const isGrouped =
            !dateLabel &&
            prev !== null &&
            prev.authorId === msg.authorId &&
            !msg.replyTo &&
            new Date(msg.createdAtUtc).getTime() -
              new Date(prev.createdAtUtc).getTime() <
              300_000;

          return (
            <Fragment key={msg.id}>
              {dateLabel ? (
                <div className="flex items-center gap-3 py-2 text-[10px] text-sky-200/55">
                  <span className="h-px flex-1 bg-white/10" />
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono">
                    {dateLabel}
                  </span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
              ) : null}
              <ChatMessageItem
                message={msg}
                isGrouped={isGrouped}
                isAuthorOnline={onlineSet.has(msg.authorId)}
                currentUserId={currentUserId}
                canModerate={canModerate}
                isHighlighted={highlightedId === msg.id}
                onReply={onReply}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleReaction={onToggleReaction}
                onTogglePin={onTogglePin}
                onOpenLightbox={onOpenLightbox}
                onOpenAuthorProfile={onOpenAuthorProfile}
                onJumpToMessage={onJumpToMessage}
              />
            </Fragment>
          );
        })
      )}
    </div>
  );
}

function getDateDividerLabel(
  prevIso: string | undefined,
  currIso: string
): string | null {
  const curr = new Date(currIso);
  if (Number.isNaN(curr.getTime())) {
    return null;
  }
  if (prevIso) {
    const prev = new Date(prevIso);
    if (prev.toDateString() === curr.toDateString()) {
      return null;
    }
  }
  const now = new Date();
  if (curr.toDateString() === now.toDateString()) {
    return "Сегодня";
  }
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1
  );
  if (curr.toDateString() === yesterday.toDateString()) {
    return "Вчера";
  }
  return curr.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}
