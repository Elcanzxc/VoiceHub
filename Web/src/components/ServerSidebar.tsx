"use client";

import type { PreviewServerItem } from "@/types/contracts";

interface ServerSidebarProps {
  servers: readonly PreviewServerItem[];
  activeServerId: string;
  onSelectServer: (serverId: string) => void;
}

export function ServerSidebar({
  servers,
  activeServerId,
  onSelectServer,
}: ServerSidebarProps) {
  return (
    <aside
      aria-label="Список серверов"
      className="flex h-full w-[72px] shrink-0 flex-col items-center gap-2 bg-discord-rail py-3"
    >
      {servers.map((server) => {
        const isActive = server.id === activeServerId;
        return (
          <button
            key={server.id}
            type="button"
            title={server.name}
            onClick={() => onSelectServer(server.id)}
            className={`group relative flex h-12 w-12 items-center justify-center text-sm font-semibold transition-all duration-150 ${
              isActive
                ? "rounded-2xl bg-discord-accent text-white"
                : "rounded-3xl bg-discord-stage text-zinc-300 hover:rounded-2xl hover:bg-discord-accent hover:text-white"
            }`}
          >
            <span
              className={`absolute -left-3 w-1 rounded-r-full bg-white transition-all ${
                isActive ? "h-10" : "h-0 group-hover:h-5"
              }`}
            />
            {server.initials}
          </button>
        );
      })}

      <div className="my-1 h-0.5 w-8 rounded-full bg-zinc-700/70" />

      <button
        type="button"
        title="Создать или добавить сервер (скоро)"
        className="flex h-12 w-12 items-center justify-center rounded-3xl bg-discord-stage text-xl font-medium text-discord-online transition-all duration-150 hover:rounded-2xl hover:bg-discord-online hover:text-white"
      >
        +
      </button>
    </aside>
  );
}
