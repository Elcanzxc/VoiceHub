"use client";

import { PlusIcon } from "@/components/icons/SpatialIcons";
import type { ServerDetailsDto } from "@/types/contracts";

interface ServerSidebarProps {
  readonly servers: readonly ServerDetailsDto[];
  readonly activeServerId: string | null;
  readonly onlineUsersByServer: Readonly<Record<string, readonly string[]>>;
  readonly onSelectServer: (serverId: string) => void;
  readonly onOpenAddServer: () => void;
}

export function ServerSidebar({
  servers,
  activeServerId,
  onlineUsersByServer,
  onSelectServer,
  onOpenAddServer,
}: ServerSidebarProps) {
  return (
    <aside
      aria-label="Список серверов"
      className="liquid-glass flex shrink-0 flex-col items-center justify-between rounded-full px-2.5 py-4"
    >
      <div className="spatial-scroll flex max-h-[calc(100vh-11rem)] flex-col items-center gap-3 overflow-y-auto px-0.5">
        {servers.map((server) => {
          const isActive = server.id === activeServerId;
          const onlineCount = onlineUsersByServer[server.id]?.length ?? 0;
          return (
            <button
              key={server.id}
              type="button"
              title={`${server.name} · ${onlineCount} в сети из ${server.memberCount}`}
              aria-label={`Выбрать сервер ${server.name}`}
              aria-pressed={isActive}
              onClick={() => onSelectServer(server.id)}
              style={
                isActive
                  ? {
                      backgroundImage: `linear-gradient(135deg, ${server.accentFrom}, ${server.accentTo})`,
                    }
                  : undefined
              }
              className={`group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
                isActive
                  ? "scale-105 border border-white/60 text-white shadow-[0_0_24px_rgba(56,189,248,0.45)]"
                  : "border border-white/15 bg-white/10 text-sky-100 hover:scale-105 hover:border-white/35 hover:bg-white/18"
              }`}
            >
              {server.initials}
              <span
                className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#0e1930] ${
                  onlineCount > 0 ? "bg-emerald-400" : "bg-slate-500"
                }`}
              />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onOpenAddServer}
        title="Создать новый сервер или войти по инвайт-коду"
        aria-label="Создать или добавить сервер"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/8 text-sky-200 transition-all duration-200 hover:scale-105 hover:border-sky-300/50 hover:bg-sky-400/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </aside>
  );
}
