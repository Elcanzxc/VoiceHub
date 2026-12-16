"use client";

import { useEffect, useState } from "react";
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  HashIcon,
  SoundWaveIcon,
  TrashIcon,
} from "@/components/icons/SpatialIcons";
import {
  ROLE_LABELS,
  ServerMemberList,
} from "@/components/modals/ServerMemberList";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { ChannelKind, ServerDetailsDto } from "@/types/contracts";

interface ServerManageModalProps {
  readonly token: string;
  readonly server: ServerDetailsDto;
  readonly currentUserId: string;
  readonly onClose: () => void;
}

export function ServerManageModal({
  token,
  server,
  currentUserId,
  onClose,
}: ServerManageModalProps) {
  const [copied, setCopied] = useState(false);
  const [channelName, setChannelName] = useState("");
  const [channelKind, setChannelKind] = useState<ChannelKind>("text");

  const isMutating = useWorkspaceStore((s) => s.isMutating);
  const error = useWorkspaceStore((s) => s.error);
  const createChannel = useWorkspaceStore((s) => s.createChannel);
  const deleteChannel = useWorkspaceStore((s) => s.deleteChannel);
  const setMemberRole = useWorkspaceStore((s) => s.setMemberRole);
  const clearWorkspaceError = useWorkspaceStore((s) => s.clearWorkspaceError);

  const isOwner = server.myRole === "owner";
  const canManageChannels = server.myRole === "owner" || server.myRole === "admin";

  useEffect(() => {
    clearWorkspaceError();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [clearWorkspaceError, onClose]);

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(server.inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Код также доступен для ручного выделения (select-text).
    }
  };

  const handleAddChannel = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const created = await createChannel(token, server.id, channelName, channelKind);
    if (created) {
      setChannelName("");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Управление сервером ${server.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
    >
      <div className="liquid-glass spatial-scroll max-h-[88vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-3xl p-6 text-sky-50">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {server.name}
            </h2>
            <p className="text-xs text-sky-100/70">
              Ваша роль: {ROLE_LABELS[server.myRole]} · Участников: {server.memberCount}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки сервера"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 hover:bg-white/20"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-2.5 text-xs text-rose-100 select-text"
          >
            {error}
          </div>
        ) : null}

        <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div>
            <p className="font-display text-xs font-semibold text-white">
              Инвайт-код для приглашения друзей
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-sky-300 select-text">
              {server.inviteCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow-sm hover:scale-[1.02]"
          >
            {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
            <span>{copied ? "Код скопирован" : "Скопировать код"}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-display text-xs font-bold tracking-wide text-sky-200 uppercase">
            Комнаты сервера ({server.channels.length})
          </h3>

          {canManageChannels ? (
            <form onSubmit={handleAddChannel} className="flex flex-wrap gap-2">
              <div className="flex rounded-full border border-white/15 bg-white/8 p-0.5">
                <button
                  type="button"
                  onClick={() => setChannelKind("text")}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    channelKind === "text" ? "bg-sky-400 font-semibold text-slate-950" : "text-sky-100"
                  }`}
                >
                  Текст
                </button>
                <button
                  type="button"
                  onClick={() => setChannelKind("voice")}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    channelKind === "voice" ? "bg-sky-400 font-semibold text-slate-950" : "text-sky-100"
                  }`}
                >
                  Голос
                </button>
              </div>
              <input
                type="text"
                value={channelName}
                onChange={(e) => setChannelName(e.target.value)}
                placeholder="Название новой комнаты..."
                maxLength={36}
                required
                className="h-9 min-w-44 flex-1 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
              />
              <button
                type="submit"
                disabled={isMutating}
                className="h-9 rounded-full border border-sky-300/40 bg-sky-400/20 px-4 font-display text-xs font-semibold text-sky-100 hover:bg-sky-400/30 disabled:opacity-50"
              >
                Добавить
              </button>
            </form>
          ) : (
            <p className="text-xs text-sky-200/65">
              Создавать и удалять комнаты может создатель сервера и участники с правом управления.
            </p>
          )}

          <div className="space-y-1.5">
            {server.channels.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/6 px-3.5 py-2"
              >
                <div className="flex items-center gap-2 text-xs text-white">
                  {ch.kind === "voice" ? (
                    <SoundWaveIcon className="h-3.5 w-3.5 text-sky-300" />
                  ) : (
                    <HashIcon className="h-3.5 w-3.5 text-sky-300" />
                  )}
                  <span>{ch.name}</span>
                </div>
                {canManageChannels && server.channels.length > 1 ? (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => void deleteChannel(token, server.id, ch.id)}
                    aria-label={`Удалить комнату ${ch.name}`}
                    className="rounded-lg p-1 text-rose-300/80 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <ServerMemberList
          serverId={server.id}
          members={server.members}
          currentUserId={currentUserId}
          isOwner={isOwner}
          isMutating={isMutating}
          onSetRole={(memberUserId, role) =>
            void setMemberRole(token, server.id, memberUserId, role)
          }
        />
      </div>
    </div>
  );
}
