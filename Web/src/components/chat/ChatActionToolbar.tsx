"use client";

import {
  EditPencilIcon,
  PinIcon,
  REACTION_ORDER,
  ReactionSvg,
  ReplyArrowIcon,
  SmilePlusIcon,
} from "@/components/chat/ChatReactionIcons";
import { TrashIcon } from "@/components/icons/SpatialIcons";
import type { ChatMessageDto, ChatReactionKey } from "@/types/contracts";

interface ChatActionToolbarProps {
  readonly message: ChatMessageDto;
  readonly isOwn: boolean;
  readonly canModerate: boolean;
  readonly canDelete: boolean;
  readonly pickerOpen: boolean;
  readonly onTogglePicker: () => void;
  readonly onPickReaction: (key: ChatReactionKey) => void;
  readonly onReply: () => void;
  readonly onEdit: () => void;
  readonly onTogglePin: () => void;
  readonly onDelete: () => void;
}

export function ChatActionToolbar({
  message,
  isOwn,
  canModerate,
  canDelete,
  pickerOpen,
  onTogglePicker,
  onPickReaction,
  onReply,
  onEdit,
  onTogglePin,
  onDelete,
}: ChatActionToolbarProps) {
  return (
    <div className="invisible absolute -top-3 right-3 z-10 flex items-center gap-0.5 rounded-full border border-white/20 bg-[#0d162e]/95 px-1.5 py-1 shadow-lg backdrop-blur-md group-focus-within:visible group-hover:visible">
      <div className="relative">
        <button
          type="button"
          onClick={onTogglePicker}
          title="Поставить реакцию"
          aria-label="Поставить реакцию"
          className="rounded-full p-1.5 text-sky-200 hover:bg-white/15 hover:text-white"
        >
          <SmilePlusIcon className="h-3.5 w-3.5" />
        </button>

        {pickerOpen ? (
          <div className="absolute top-8 right-0 z-20 flex items-center gap-1 rounded-full border border-white/20 bg-[#0a1126] px-2 py-1.5 shadow-xl">
            {REACTION_ORDER.map((r) => (
              <button
                key={r.key}
                type="button"
                title={r.label}
                aria-label={r.label}
                onClick={() => onPickReaction(r.key)}
                className="rounded-full p-1.5 text-sky-200 transition-transform hover:scale-120 hover:bg-white/15 hover:text-sky-300"
              >
                <ReactionSvg reaction={r.key} className="h-4 w-4" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onReply}
        title="Ответить"
        aria-label="Ответить на сообщение"
        className="rounded-full p-1.5 text-sky-200 hover:bg-white/15 hover:text-white"
      >
        <ReplyArrowIcon className="h-3.5 w-3.5" />
      </button>

      {isOwn ? (
        <button
          type="button"
          onClick={onEdit}
          title="Редактировать"
          aria-label="Редактировать сообщение"
          className="rounded-full p-1.5 text-sky-200 hover:bg-white/15 hover:text-white"
        >
          <EditPencilIcon className="h-3.5 w-3.5" />
        </button>
      ) : null}

      {canModerate ? (
        <button
          type="button"
          onClick={onTogglePin}
          title={message.isPinned ? "Открепить" : "Закрепить"}
          aria-label={message.isPinned ? "Открепить" : "Закрепить"}
          className={`rounded-full p-1.5 hover:bg-white/15 ${
            message.isPinned ? "text-amber-300" : "text-sky-200 hover:text-white"
          }`}
        >
          <PinIcon className="h-3.5 w-3.5" />
        </button>
      ) : null}

      {canDelete ? (
        <button
          type="button"
          onClick={onDelete}
          title="Удалить сообщение у всех"
          aria-label="Удалить сообщение у всех"
          className="rounded-full p-1.5 text-rose-300/90 hover:bg-rose-500/25 hover:text-rose-200"
        >
          <TrashIcon className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
