"use client";

import { KeyInviteIcon, PlusIcon } from "@/components/icons/SpatialIcons";

interface EmptyWorkspaceCardProps {
  readonly displayName: string;
  readonly onCreateServer: () => void;
  readonly onJoinServer: () => void;
}

export function EmptyWorkspaceCard({
  displayName,
  onCreateServer,
  onJoinServer,
}: EmptyWorkspaceCardProps) {
  return (
    <section
      aria-label="Добро пожаловать"
      className="liquid-glass flex flex-1 flex-col items-center justify-center rounded-3xl p-8 text-center"
    >
      <div className="max-w-md space-y-4">
        <span className="inline-block rounded-full border border-sky-300/30 bg-sky-400/15 px-3.5 py-1 font-mono text-[11px] text-sky-200">
          ПРОФИЛЬ ГОТОВ
        </span>
        <h1 className="font-display text-2xl font-bold text-white">
          Добро пожаловать, {displayName}
        </h1>
        <p className="text-xs leading-relaxed text-sky-100/80 md:text-sm">
          Создай свой первый сервер для друзей (сразу появятся текстовая и голосовая комнаты + инвайт-код) или введи код приглашения от друга.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onCreateServer}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 px-5 py-2.5 font-display text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.02]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Создать свой сервер</span>
          </button>
          <button
            type="button"
            onClick={onJoinServer}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 font-display text-xs font-semibold text-white transition-colors hover:bg-white/18"
          >
            <KeyInviteIcon className="h-4 w-4" />
            <span>Войти по инвайт-коду</span>
          </button>
        </div>
      </div>
    </section>
  );
}
