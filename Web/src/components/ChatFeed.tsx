"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatFeedHeader } from "@/components/chat/ChatFeedHeader";
import { ChatMessageViewport } from "@/components/chat/ChatMessageViewport";
import { MediaLightboxModal, MemberProfileCardModal, PinnedMessagesModal } from "@/components/chat/ChatOverlays";
import type { ChatRealtimeController } from "@/hooks/useSignalR";
import { chatApi } from "@/lib/chatApi";
import { useChatStore, type TypingUserEntry } from "@/store/chatStore";
import type { ChannelDto, ChatMessageDto, ServerDetailsDto, UploadedAttachmentDto } from "@/types/contracts";

const EMPTY_MESSAGES: readonly ChatMessageDto[] = [];
const EMPTY_TYPING: readonly TypingUserEntry[] = [];
const EMPTY_ONLINE: readonly string[] = [];

interface ChatFeedProps {
  readonly token: string;
  readonly server: ServerDetailsDto;
  readonly channel: ChannelDto;
  readonly currentUserId: string;
  readonly compact: boolean;
  readonly realtime: ChatRealtimeController;
}

export function ChatFeed({ token, server, channel, currentUserId, compact, realtime }: ChatFeedProps) {
  const messages = useChatStore((s) => s.messagesByChannel[channel.id] ?? EMPTY_MESSAGES);
  const hasMore = useChatStore((s) => Boolean(s.hasMoreByChannel[channel.id]));
  const pins = useChatStore((s) => s.pinnedByChannel[channel.id] ?? EMPTY_MESSAGES);
  const typingUsers = useChatStore((s) => s.typingByChannel[channel.id] ?? EMPTY_TYPING);
  const onlineUserIds = useChatStore((s) => s.onlineUsersByServer[server.id] ?? EMPTY_ONLINE);
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const loadingChannelId = useChatStore((s) => s.loadingChannelId);
  const loadingOlderChannelId = useChatStore((s) => s.loadingOlderChannelId);
  const replyingTo = useChatStore((s) => s.replyingTo);
  const editingMessage = useChatStore((s) => s.editingMessage);
  const chatError = useChatStore((s) => s.error);

  const loadOlderMessages = useChatStore((s) => s.loadOlderMessages);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const setEditingMessage = useChatStore((s) => s.setEditingMessage);
  const setChatError = useChatStore((s) => s.setChatError);

  const [stagedAttachments, setStagedAttachments] = useState<readonly UploadedAttachmentDto[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showNewPill, setShowNewPill] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ readonly url: string; readonly name: string } | null>(null);
  const [pinsOpen, setPinsOpen] = useState(false);
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const prevLastMsgIdRef = useRef<string | null>(null);

  const canModerate = server.myRole === "owner" || server.myRole === "admin";
  const onlineSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);

  const scrollToBottom = useCallback((smooth = false) => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    nearBottomRef.current = true;
    setShowNewPill(false);
  }, []);

  useEffect(() => {
    const lastId = messages[messages.length - 1]?.id ?? null;
    if (lastId && lastId !== prevLastMsgIdRef.current) {
      const wasInitial = prevLastMsgIdRef.current === null;
      prevLastMsgIdRef.current = lastId;
      window.requestAnimationFrame(() => {
        if (nearBottomRef.current || wasInitial) {
          scrollToBottom(!wasInitial);
        } else {
          setShowNewPill(true);
        }
      });
    }
  }, [messages, scrollToBottom]);

  const handleUploadFiles = useCallback(
    async (files: readonly File[]) => {
      const remaining = 4 - stagedAttachments.length;
      if (remaining <= 0) {
        setChatError("К одному сообщению можно прикрепить максимум 4 файла.");
        return;
      }
      setIsUploading(true);
      setChatError(null);
      try {
        const uploaded: UploadedAttachmentDto[] = [];
        for (const file of files.slice(0, remaining)) {
          uploaded.push(await chatApi.uploadAttachment(token, channel.id, file));
        }
        setStagedAttachments((prev) => [...prev, ...uploaded]);
      } catch (err) {
        setChatError(err instanceof Error ? err.message : "Ошибка загрузки файла.");
      } finally {
        setIsUploading(false);
      }
    },
    [channel.id, setChatError, stagedAttachments.length, token]
  );

  const handleSubmitMessage = async (text: string): Promise<boolean> => {
    setChatError(null);
    if (editingMessage) {
      const ok = await realtime.editMessage(editingMessage.id, text);
      if (ok) {
        setEditingMessage(null);
      }
      return ok;
    }
    const ok = await realtime.sendMessage({
      channelId: channel.id,
      content: text,
      replyToMessageId: replyingTo?.id ?? null,
      attachments: stagedAttachments,
    });
    if (ok) {
      setStagedAttachments([]);
      setReplyingTo(null);
      scrollToBottom(true);
    }
    return ok;
  };

  const handleJumpToMessage = useCallback((messageId: string) => {
    const el = document.getElementById(`chat-msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedId(messageId);
      window.setTimeout(() => setHighlightedId(null), 1800);
    }
  }, []);

  const inspectedMember = useMemo(
    () => server.members.find((m) => m.userId === inspectedUserId) ?? null,
    [server.members, inspectedUserId]
  );

  return (
    <aside
      aria-label={`Чат комнаты ${channel.name}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const dropped = Array.from(e.dataTransfer.files);
        if (dropped.length > 0) {
          void handleUploadFiles(dropped);
        }
      }}
      className={`liquid-glass relative flex flex-col justify-between rounded-3xl p-4 ${
        compact ? "w-full shrink-0 lg:w-88 xl:w-96" : "min-w-0 flex-1 p-5"
      }`}
    >
      {isDragOver ? (
        <div className="pointer-events-none absolute inset-2 z-30 flex items-center justify-center rounded-3xl border-2 border-dashed border-sky-300 bg-slate-950/80 backdrop-blur-md">
          <p className="font-display text-sm font-bold text-sky-200">
            Отпустите фото, скриншот или видео для отправки
          </p>
        </div>
      ) : null}

      <ChatFeedHeader
        channel={channel}
        connectionStatus={connectionStatus}
        pinsCount={pins.length}
        onlineCount={onlineUserIds.length}
        onOpenPins={() => setPinsOpen(true)}
      />

      {chatError ? (
        <div role="alert" onClick={() => setChatError(null)} className="mt-2 cursor-pointer rounded-xl border border-rose-400/40 bg-rose-500/18 px-3 py-1.5 text-[11px] text-rose-100">
          {chatError}
        </div>
      ) : null}

      <ChatMessageViewport
        scrollRef={scrollRef}
        channelName={channel.name}
        messages={messages}
        hasMore={hasMore}
        isLoadingInitial={loadingChannelId === channel.id}
        isLoadingOlder={loadingOlderChannelId === channel.id}
        onlineSet={onlineSet}
        currentUserId={currentUserId}
        canModerate={canModerate}
        highlightedId={highlightedId}
        onScroll={() => {
          const el = scrollRef.current;
          if (el) {
            nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
            if (nearBottomRef.current) {
              setShowNewPill(false);
            }
          }
        }}
        onLoadOlder={() => void loadOlderMessages(token, channel.id)}
        onReply={setReplyingTo}
        onEdit={setEditingMessage}
        onDelete={(id) => void realtime.deleteMessage(id)}
        onToggleReaction={(id, key) => void realtime.toggleReaction(id, key)}
        onTogglePin={(id) => void realtime.togglePin(id)}
        onOpenLightbox={(url, name) => setLightbox({ url, name })}
        onOpenAuthorProfile={setInspectedUserId}
        onJumpToMessage={handleJumpToMessage}
      />

      {showNewPill ? (
        <button type="button" onClick={() => scrollToBottom(true)} className="mx-auto mb-1.5 rounded-full bg-sky-400 px-3.5 py-1 font-display text-[11px] font-bold text-slate-950 shadow-lg hover:scale-105">
          Новые сообщения ↓
        </button>
      ) : null}

      {typingUsers.length > 0 ? (
        <div className="flex items-center gap-2 px-2 pb-1 text-[11px] text-sky-300">
          <span className="inline-flex gap-0.5">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-300" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-300 [animation-delay:120ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-300 [animation-delay:240ms]" />
          </span>
          <span className="truncate">
            {typingUsers.map((u) => u.displayName).join(", ")}{" "}
            {typingUsers.length === 1 ? "печатает..." : "печатают..."}
          </span>
        </div>
      ) : null}

      <ChatComposer
        key={editingMessage?.id ?? "composer-new"}
        channelName={channel.name}
        initialDraft={editingMessage?.content ?? ""}
        replyingTo={replyingTo}
        editingMessage={editingMessage}
        stagedAttachments={stagedAttachments}
        isUploading={isUploading}
        onUploadFiles={handleUploadFiles}
        onRemoveAttachment={(url) => setStagedAttachments((prev) => prev.filter((a) => a.fileUrl !== url))}
        onCancelContext={() => {
          setReplyingTo(null);
          setEditingMessage(null);
        }}
        onRequestEditLastOwn={() => {
          const lastOwn = [...messages].reverse().find((m) => m.authorId === currentUserId);
          if (lastOwn) {
            setEditingMessage(lastOwn);
          }
        }}
        onTyping={() => realtime.sendTyping(channel.id)}
        onSubmitMessage={handleSubmitMessage}
      />

      {lightbox ? (
        <MediaLightboxModal imageUrl={lightbox.url} fileName={lightbox.name} onClose={() => setLightbox(null)} />
      ) : null}
      {pinsOpen ? (
        <PinnedMessagesModal
          pins={pins}
          canManagePins={canModerate}
          onJumpToMessage={handleJumpToMessage}
          onUnpin={(id) => void realtime.togglePin(id)}
          onClose={() => setPinsOpen(false)}
        />
      ) : null}
      {inspectedMember ? (
        <MemberProfileCardModal
          member={inspectedMember}
          isOnline={onlineSet.has(inspectedMember.userId)}
          onClose={() => setInspectedUserId(null)}
        />
      ) : null}
    </aside>
  );
}
