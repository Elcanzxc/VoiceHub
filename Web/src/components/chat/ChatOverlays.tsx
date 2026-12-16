"use client";

import { useEffect } from "react";
import { PinIcon } from "@/components/chat/ChatReactionIcons";
import { CloseIcon } from "@/components/icons/SpatialIcons";
import { ROLE_LABELS } from "@/components/modals/ServerMemberList";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type { ChatMessageDto, ServerMemberDto } from "@/types/contracts";

export function MediaLightboxModal({
  imageUrl,
  fileName,
  onClose,
}: {
  readonly imageUrl: string;
  readonly fileName: string;
  readonly onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Просмотр изображения ${fileName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/85 p-6 backdrop-blur-lg"
    >
      <div className="mb-3 flex w-full max-w-5xl items-center justify-between">
        <span className="truncate font-mono text-xs text-sky-100/85">
          {fileName}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={fileName}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82vh] max-w-5xl rounded-2xl border border-white/20 object-contain shadow-2xl"
      />
    </div>
  );
}

export function PinnedMessagesModal({
  pins,
  canManagePins,
  onJumpToMessage,
  onUnpin,
  onClose,
}: {
  readonly pins: readonly ChatMessageDto[];
  readonly canManagePins: boolean;
  readonly onJumpToMessage: (messageId: string) => void;
  readonly onUnpin: (messageId: string) => void;
  readonly onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Закреплённые сообщения комнаты"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
    >
      <div className="liquid-glass spatial-scroll max-h-[80vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-3xl p-5 text-sky-50">
        <div className="flex items-center justify-between border-b border-white/12 pb-3">
          <div className="flex items-center gap-2">
            <PinIcon className="h-4 w-4 text-amber-300" />
            <h3 className="font-display text-sm font-bold text-white">
              Закреплённые сообщения ({pins.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть закреплённые"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 hover:bg-white/20"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {pins.length === 0 ? (
          <p className="py-4 text-center text-xs text-sky-200/70">
            В этой комнате пока нет закреплённых сообщений.
          </p>
        ) : (
          pins.map((pin) => (
            <div
              key={pin.id}
              className="liquid-glass-subtle space-y-2 rounded-2xl p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{ color: pin.authorColor }}
                  className="font-display text-xs font-semibold"
                >
                  {pin.authorName}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToMessage(pin.id);
                      onClose();
                    }}
                    className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] text-sky-200 hover:bg-white/20"
                  >
                    Перейти
                  </button>
                  {canManagePins ? (
                    <button
                      type="button"
                      onClick={() => onUnpin(pin.id)}
                      className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-0.5 text-[11px] text-amber-200 hover:bg-amber-400/25"
                    >
                      Открепить
                    </button>
                  ) : null}
                </div>
              </div>
              <p className="line-clamp-3 text-xs text-sky-50/90 select-text">
                {pin.content ||
                  (pin.attachments.length > 0 ? "[Медиавложение]" : "")}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function MemberProfileCardModal({
  member,
  isOnline,
  onClose,
}: {
  readonly member: ServerMemberDto;
  readonly isOnline: boolean;
  readonly onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const avatarSrc = resolveMediaUrl(member.avatarUrl);
  const bannerSrc = resolveMediaUrl(member.bannerUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Карточка участника ${member.displayName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass w-full max-w-sm overflow-hidden rounded-3xl text-sky-50"
      >
        <div
          className="relative h-28 w-full bg-cover bg-center"
          style={
            bannerSrc
              ? { backgroundImage: `url("${bannerSrc}")` }
              : {
                  backgroundImage: `linear-gradient(135deg, ${member.accentColor}80 0%, #1e1b4b 100%)`,
                }
          }
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карточку"
            className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white hover:bg-slate-900"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="px-5 pb-5">
          <div className="-mt-9 flex items-end justify-between">
            <div className="relative">
              {avatarSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarSrc}
                  alt={member.displayName}
                  className="h-18 w-18 rounded-full border-4 border-[#0b1226] object-cover shadow-lg"
                />
              ) : (
                <div
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${member.accentColor}, #6366f1)`,
                  }}
                  className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-[#0b1226] font-display text-lg font-bold text-white shadow-lg"
                >
                  {computeInitials(member.displayName)}
                </div>
              )}
              <span
                className={`absolute right-0.5 bottom-0.5 h-4 w-4 rounded-full border-2 border-[#0b1226] ${
                  isOnline ? "bg-emerald-400" : "bg-slate-500"
                }`}
              />
            </div>

            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-sky-100">
              {ROLE_LABELS[member.role]}
            </span>
          </div>

          <div className="mt-3 space-y-1 select-text">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-bold text-white">
                {member.displayName}
              </h3>
              <span
                className={`text-[11px] font-medium ${
                  isOnline ? "text-emerald-300" : "text-sky-200/55"
                }`}
              >
                {isOnline ? "в сети" : "не в сети"}
              </span>
            </div>
            {member.username ? (
              <p className="font-mono text-xs text-sky-300">
                @{member.username}
              </p>
            ) : null}
            {member.bio ? (
              <p className="pt-2 text-xs leading-relaxed text-sky-100/85">
                {member.bio}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
