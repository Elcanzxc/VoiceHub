"use client";

import { useState } from "react";
import { ChatActionToolbar } from "@/components/chat/ChatActionToolbar";
import {
  PinIcon,
  ReactionSvg,
  ReplyArrowIcon,
} from "@/components/chat/ChatReactionIcons";
import { ChatRichText } from "@/components/chat/ChatRichText";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type { ChatMessageDto, ChatReactionKey } from "@/types/contracts";

interface ChatMessageItemProps {
  readonly message: ChatMessageDto;
  readonly isGrouped: boolean;
  readonly isAuthorOnline: boolean;
  readonly currentUserId: string;
  readonly canModerate: boolean;
  readonly isHighlighted: boolean;
  readonly onReply: (msg: ChatMessageDto) => void;
  readonly onEdit: (msg: ChatMessageDto) => void;
  readonly onDelete: (messageId: string) => void;
  readonly onToggleReaction: (messageId: string, key: ChatReactionKey) => void;
  readonly onTogglePin: (messageId: string) => void;
  readonly onOpenLightbox: (url: string, fileName: string) => void;
  readonly onOpenAuthorProfile: (authorId: string) => void;
  readonly onJumpToMessage: (messageId: string) => void;
}

export function ChatMessageItem({
  message,
  isGrouped,
  isAuthorOnline,
  currentUserId,
  canModerate,
  isHighlighted,
  onReply,
  onEdit,
  onDelete,
  onToggleReaction,
  onTogglePin,
  onOpenLightbox,
  onOpenAuthorProfile,
  onJumpToMessage,
}: ChatMessageItemProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const isOwn = message.authorId === currentUserId;
  const canDelete = isOwn || canModerate;
  const avatarSrc = resolveMediaUrl(message.authorAvatarUrl);
  const timeStr = formatTime(message.createdAtUtc);

  return (
    <article
      id={`chat-msg-${message.id}`}
      onMouseLeave={() => setPickerOpen(false)}
      className={`group relative rounded-2xl px-3.5 transition-all duration-200 ${
        isGrouped ? "py-1" : "liquid-glass-subtle mt-2 py-2.5"
      } ${
        isHighlighted
          ? "bg-sky-400/15 ring-2 ring-sky-300/80"
          : "hover:bg-white/10"
      }`}
    >
      <ChatActionToolbar
        message={message}
        isOwn={isOwn}
        canModerate={canModerate}
        canDelete={canDelete}
        pickerOpen={pickerOpen}
        onTogglePicker={() => setPickerOpen((v) => !v)}
        onPickReaction={(key) => {
          onToggleReaction(message.id, key);
          setPickerOpen(false);
        }}
        onReply={() => onReply(message)}
        onEdit={() => onEdit(message)}
        onTogglePin={() => onTogglePin(message.id)}
        onDelete={() => onDelete(message.id)}
      />

      {message.replyTo ? (
        <button
          type="button"
          onClick={() => onJumpToMessage(message.replyTo!.messageId)}
          className="mb-1.5 flex max-w-full items-center gap-1.5 rounded-lg border-l-2 border-sky-400 bg-white/5 px-2.5 py-1 text-left text-[11px] text-sky-200/80 hover:bg-white/10"
        >
          <ReplyArrowIcon className="h-3 w-3 shrink-0 text-sky-300" />
          <span
            style={{ color: message.replyTo.authorColor }}
            className="shrink-0 font-semibold"
          >
            {message.replyTo.authorName}:
          </span>
          <span className="truncate">
            {message.replyTo.contentSnippet ||
              (message.replyTo.hasAttachments ? "[медиавложение]" : "")}
          </span>
        </button>
      ) : null}

      <div className="flex items-start gap-3">
        {!isGrouped ? (
          <button
            type="button"
            onClick={() => onOpenAuthorProfile(message.authorId)}
            aria-label={`Профиль ${message.authorName}`}
            className="relative mt-0.5 shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-sky-300"
          >
            {avatarSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarSrc}
                alt={message.authorName}
                className="h-9 w-9 rounded-full object-cover shadow-sm"
              />
            ) : (
              <span
                style={{
                  backgroundImage: `linear-gradient(135deg, ${message.authorColor}, #6366f1)`,
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold text-white shadow-sm"
              >
                {computeInitials(message.authorName)}
              </span>
            )}
            <span
              className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e1930] ${
                isAuthorOnline ? "bg-emerald-400" : "bg-slate-500"
              }`}
            />
          </button>
        ) : (
          <span className="w-9 shrink-0 pt-1 text-right font-mono text-[10px] text-sky-200/0 group-hover:text-sky-200/45">
            {timeStr}
          </span>
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          {!isGrouped ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuthorProfile(message.authorId)}
                style={{ color: message.authorColor }}
                className="font-display text-xs font-bold hover:underline"
              >
                {message.authorName}
              </button>
              <span className="font-mono text-[10px] text-sky-200/55">
                {timeStr}
              </span>
              {message.editedAtUtc ? (
                <span className="text-[10px] text-sky-200/45">(изм.)</span>
              ) : null}
              {message.isPinned ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                  <PinIcon className="h-2.5 w-2.5" />
                  Закреплено
                </span>
              ) : null}
            </div>
          ) : null}

          <ChatRichText content={message.content} />

          {message.attachments.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {message.attachments.map((att) => {
                const mediaSrc = resolveMediaUrl(att.fileUrl);
                if (!mediaSrc) {
                  return null;
                }
                if (att.mediaKind === "video") {
                  return (
                    <video
                      key={att.id}
                      src={mediaSrc}
                      controls
                      preload="metadata"
                      className="max-h-72 max-w-full rounded-2xl border border-white/15 bg-slate-950/70 shadow-md sm:max-w-sm"
                    />
                  );
                }
                return (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onOpenLightbox(mediaSrc, att.fileName)}
                    className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/40 transition-transform hover:scale-[1.01]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaSrc}
                      alt={att.fileName}
                      loading="lazy"
                      className="max-h-64 max-w-full object-cover sm:max-w-xs"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}

          {message.reactions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {message.reactions.map((reaction) => {
                const reacted = reaction.userIds.includes(currentUserId);
                return (
                  <button
                    key={reaction.key}
                    type="button"
                    onClick={() => onToggleReaction(message.id, reaction.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-all ${
                      reacted
                        ? "border-sky-300/60 bg-sky-400/22 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.22)]"
                        : "border-white/14 bg-white/6 text-sky-200/85 hover:border-white/30 hover:bg-white/12"
                    }`}
                  >
                    <ReactionSvg reaction={reaction.key} className="h-3.5 w-3.5" />
                    <span>{reaction.count}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function formatTime(isoUtc: string): string {
  const d = new Date(isoUtc);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
