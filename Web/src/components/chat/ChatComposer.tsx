"use client";

import { useEffect, useRef, useState } from "react";
import {
  EditPencilIcon,
  PaperclipMediaIcon,
  ReplyArrowIcon,
} from "@/components/chat/ChatReactionIcons";
import { CloseIcon, SendIcon } from "@/components/icons/SpatialIcons";
import { resolveMediaUrl } from "@/lib/apiClient";
import type { ChatMessageDto, UploadedAttachmentDto } from "@/types/contracts";

interface ChatComposerProps {
  readonly channelName: string;
  readonly initialDraft: string;
  readonly replyingTo: ChatMessageDto | null;
  readonly editingMessage: ChatMessageDto | null;
  readonly stagedAttachments: readonly UploadedAttachmentDto[];
  readonly isUploading: boolean;
  readonly onUploadFiles: (files: readonly File[]) => Promise<void>;
  readonly onRemoveAttachment: (fileUrl: string) => void;
  readonly onCancelContext: () => void;
  readonly onRequestEditLastOwn: () => void;
  readonly onTyping: () => void;
  readonly onSubmitMessage: (text: string) => Promise<boolean>;
}

export function ChatComposer({
  channelName,
  initialDraft,
  replyingTo,
  editingMessage,
  stagedAttachments,
  isUploading,
  onUploadFiles,
  onRemoveAttachment,
  onCancelContext,
  onRequestEditLastOwn,
  onTyping,
  onSubmitMessage,
}: ChatComposerProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editingMessage || replyingTo) {
      textareaRef.current?.focus();
    }
  }, [editingMessage, replyingTo]);

  const handleSend = async () => {
    if (isSending || isUploading) {
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed && stagedAttachments.length === 0 && !editingMessage) {
      return;
    }

    setIsSending(true);
    const ok = await onSubmitMessage(trimmed);
    setIsSending(false);
    if (ok) {
      setDraft("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape" && (replyingTo || editingMessage)) {
      e.preventDefault();
      onCancelContext();
      if (editingMessage) {
        setDraft("");
      }
      return;
    }

    if (e.key === "ArrowUp" && draft.length === 0 && !editingMessage) {
      onRequestEditLastOwn();
      return;
    }

    if (
      e.key !== "Enter" ||
      e.shiftKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    ) {
      return;
    }

    e.preventDefault();
    if (e.nativeEvent.isComposing || e.repeat) {
      return;
    }
    void handleSend();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData.items);
    const mediaFiles: File[] = [];
    for (const item of items) {
      if (
        item.kind === "file" &&
        (item.type.startsWith("image/") || item.type.startsWith("video/"))
      ) {
        const file = item.getAsFile();
        if (file) {
          mediaFiles.push(file);
        }
      }
    }
    if (mediaFiles.length > 0) {
      e.preventDefault();
      void onUploadFiles(mediaFiles);
    }
  };

  return (
    <div className="space-y-2 pt-1">
      {replyingTo || editingMessage ? (
        <div className="liquid-glass-subtle flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            {editingMessage ? (
              <EditPencilIcon className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            ) : (
              <ReplyArrowIcon className="h-3.5 w-3.5 shrink-0 text-sky-300" />
            )}
            <span className="truncate text-sky-100/90">
              {editingMessage
                ? "Редактирование сообщения"
                : `Ответ для ${replyingTo?.authorName}: ${
                    replyingTo?.content || "[медиа]"
                  }`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onCancelContext();
              if (editingMessage) {
                setDraft("");
              }
            }}
            aria-label="Отменить действие"
            className="rounded-full p-1 text-sky-200/75 hover:bg-white/15 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {stagedAttachments.length > 0 || isUploading ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/14 bg-white/7 p-2.5">
          {stagedAttachments.map((att) => {
            const mediaSrc = resolveMediaUrl(att.fileUrl);
            return (
              <div
                key={att.fileUrl}
                className="relative flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/60 p-1.5 pr-7"
              >
                {att.mediaKind === "image" && mediaSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={mediaSrc}
                    alt={att.fileName}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/30 font-mono text-[10px] font-bold text-indigo-200">
                    VIDEO
                  </span>
                )}
                <div className="max-w-28 min-w-0">
                  <p className="truncate text-[11px] font-medium text-white">
                    {att.fileName}
                  </p>
                  <p className="font-mono text-[10px] text-sky-200/65">
                    {(att.sizeBytes / (1024 * 1024)).toFixed(1)} МБ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(att.fileUrl)}
                  aria-label={`Убрать вложение ${att.fileName}`}
                  className="absolute top-1 right-1 rounded-full bg-slate-900/90 p-1 text-rose-200 hover:bg-rose-500/40"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              </div>
            );
          })}
          {isUploading ? (
            <span className="inline-flex items-center gap-2 px-2 text-xs text-sky-200">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
              Загрузка медиа...
            </span>
          ) : null}
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex items-end gap-2"
      >
        {!editingMessage ? (
          <>
            <button
              type="button"
              disabled={isUploading || stagedAttachments.length >= 4}
              onClick={() => fileInputRef.current?.click()}
              title="Прикрепить фото, скриншот или видео (также работает Ctrl+V и перетаскивание)"
              aria-label="Прикрепить фото или видео"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-sky-100 transition-colors hover:border-sky-300/50 hover:bg-white/18 hover:text-white disabled:opacity-45"
            >
              <PaperclipMediaIcon className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              onChange={(e) => {
                const list = e.target.files ? Array.from(e.target.files) : [];
                e.target.value = "";
                if (list.length > 0) {
                  void onUploadFiles(list);
                }
              }}
              className="hidden"
            />
          </>
        ) : null}

        <textarea
          ref={textareaRef}
          rows={1}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value.trim().length > 0 && !editingMessage) {
              onTyping();
            }
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={`Написать в «${channelName}» (Ctrl+V — вставить скриншот/видео)...`}
          aria-label="Текст сообщения"
          className="spatial-scroll max-h-28 min-h-10 min-w-0 flex-1 resize-none rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs leading-relaxed text-white placeholder:text-sky-200/50 focus:border-sky-300/70 focus:bg-white/14 focus:outline-none select-text"
        />

        <button
          type="submit"
          disabled={isSending || isUploading}
          aria-label={editingMessage ? "Сохранить изменения" : "Отправить сообщение"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-[0_4px_16px_rgba(56,189,248,0.35)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:opacity-50"
        >
          <SendIcon className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
