"use client";

import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import { useChatStore } from "@/store/chatStore";
import type { ServerMemberDto, ServerRole } from "@/types/contracts";

export const ROLE_LABELS: Record<ServerRole, string> = {
  owner: "Создатель",
  admin: "Управление",
  member: "Участник",
};

const EMPTY_ONLINE: readonly string[] = [];

interface ServerMemberListProps {
  readonly serverId: string;
  readonly members: readonly ServerMemberDto[];
  readonly currentUserId: string;
  readonly isOwner: boolean;
  readonly isMutating: boolean;
  readonly onSetRole: (memberUserId: string, role: "admin" | "member") => void;
}

export function ServerMemberList({
  serverId,
  members,
  currentUserId,
  isOwner,
  isMutating,
  onSetRole,
}: ServerMemberListProps) {
  const onlineIds = useChatStore(
    (s) => s.onlineUsersByServer[serverId] ?? EMPTY_ONLINE
  );
  const onlineSet = new Set(onlineIds);

  return (
    <div className="space-y-2.5">
      <h3 className="font-display text-xs font-bold tracking-wide text-sky-200 uppercase">
        Участники ({members.length}) · В сети: {onlineIds.length}
      </h3>
      <div className="space-y-2">
        {members.map((member) => {
          const avatar = resolveMediaUrl(member.avatarUrl);
          const banner = resolveMediaUrl(member.bannerUrl);
          const isSelf = member.userId === currentUserId;
          const isOnline = onlineSet.has(member.userId);
          const nextRole = member.role === "admin" ? "member" : "admin";

          return (
            <div
              key={member.userId}
              style={
                banner
                  ? {
                      backgroundImage: `linear-gradient(90deg, rgba(11,18,38,0.88) 35%, rgba(11,18,38,0.68) 100%), url("${banner}")`,
                    }
                  : undefined
              }
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/7 bg-cover bg-center px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="relative shrink-0">
                  {avatar ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={avatar}
                      alt={member.displayName}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${member.accentColor}, #6366f1)`,
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold text-white"
                    >
                      {computeInitials(member.displayName)}
                    </div>
                  )}
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#0e1930] ${
                      isOnline ? "bg-emerald-400" : "bg-slate-500"
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-display text-xs font-semibold text-white">
                      {member.displayName} {isSelf ? "(вы)" : ""}
                    </p>
                    <span
                      className={`text-[10px] ${
                        isOnline ? "text-emerald-300" : "text-sky-200/45"
                      }`}
                    >
                      {isOnline ? "в сети" : "не в сети"}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-sky-200/75">
                    {member.username ? `@${member.username}` : "профиль настраивается"}
                    {member.bio ? ` · ${member.bio}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    member.role === "owner"
                      ? "bg-amber-400/20 text-amber-200"
                      : member.role === "admin"
                        ? "bg-sky-400/20 text-sky-200"
                        : "bg-white/10 text-sky-100/75"
                  }`}
                >
                  {ROLE_LABELS[member.role]}
                </span>

                {isOwner && member.role !== "owner" ? (
                  <button
                    type="button"
                    disabled={isMutating}
                    onClick={() => onSetRole(member.userId, nextRole)}
                    className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-sky-100 hover:bg-white/20"
                  >
                    {member.role === "admin" ? "Забрать права" : "Дать права"}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
