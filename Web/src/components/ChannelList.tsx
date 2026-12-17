"use client";

import {
  HashIcon,
  KeyInviteIcon,
  PlusIcon,
  SettingsSlidersIcon,
  SoundWaveIcon,
} from "@/components/icons/SpatialIcons";
import { BRAND } from "@/config/brand";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type {
  ChannelDto,
  ServerDetailsDto,
  UserProfileDto,
  VoiceParticipantStateDto,
} from "@/types/contracts";

interface ChannelListProps {
  readonly server: ServerDetailsDto | null;
  readonly channels: readonly ChannelDto[];
  readonly activeChannelId: string | null;
  readonly activeVoiceCallChannelId: string | null;
  readonly voicePresence: readonly VoiceParticipantStateDto[];
  readonly unreadByChannel: Readonly<Record<string, number>>;
  readonly onlineCount: number;
  readonly user: UserProfileDto;
  readonly onSelectChannel: (channelId: string) => void;
  readonly onOpenServerManage: () => void;
  readonly onOpenProfile: () => void;
}

export function ChannelList({
  server,
  channels,
  activeChannelId,
  activeVoiceCallChannelId,
  voicePresence,
  unreadByChannel,
  onlineCount,
  user,
  onSelectChannel,
  onOpenServerManage,
  onOpenProfile,
}: ChannelListProps) {
  const userAvatar = resolveMediaUrl(user.avatarUrl);
  const canManageChannels =
    server?.myRole === "owner" || server?.myRole === "admin";

  return (
    <header
      aria-label="Навигация по комнатам сервера"
      className="liquid-glass flex min-h-13 flex-wrap items-center justify-between gap-3 rounded-full px-5 py-2"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-3 w-3 rounded-full bg-gradient-to-br from-sky-300 to-violet-400 shadow-[0_0_12px_rgba(56,189,248,0.75)]" />
        <span className="font-display text-sm font-bold tracking-tight text-white">
          {BRAND.name}
        </span>

        {server ? (
          <>
            <span className="text-xs text-sky-200/50">/</span>
            <button
              type="button"
              onClick={onOpenServerManage}
              title="Инвайт-код, участники и настройки сервера"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-sky-100 transition-colors hover:border-sky-300/45 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              <span>{server.name}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {onlineCount}
              </span>
              <KeyInviteIcon className="h-3.5 w-3.5 text-sky-300" />
              <SettingsSlidersIcon className="h-3.5 w-3.5 text-sky-200/75" />
            </button>
          </>
        ) : null}
      </div>

      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Комнаты">
        {channels.map((channel) => {
          const isActive = channel.id === activeChannelId;
          const isInCallHere = channel.id === activeVoiceCallChannelId;
          const unread = unreadByChannel[channel.id] ?? 0;
          const occupants =
            channel.kind === "voice"
              ? voicePresence.filter((p) => p.channelId === channel.id)
              : [];
          const hasLiveStream = occupants.some((p) => p.isScreenSharing);

          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => onSelectChannel(channel.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
                isActive
                  ? "bg-gradient-to-r from-sky-400 to-indigo-400 font-semibold text-slate-950 shadow-[0_6px_18px_rgba(56,189,248,0.35)]"
                  : isInCallHere
                    ? "border border-emerald-400/50 bg-emerald-500/18 text-emerald-100 hover:bg-emerald-500/25"
                    : "border border-white/10 bg-white/6 text-sky-100/85 hover:border-white/25 hover:bg-white/14 hover:text-white"
              }`}
            >
              {channel.kind === "voice" ? (
                <SoundWaveIcon
                  className={`h-3.5 w-3.5 ${
                    isInCallHere && !isActive ? "text-emerald-300" : ""
                  }`}
                />
              ) : (
                <HashIcon className="h-3.5 w-3.5" />
              )}
              <span>{channel.name}</span>

              {occupants.length > 0 ? (
                <span className="flex items-center -space-x-1.5">
                  {occupants.slice(0, 3).map((person) => {
                    const av = resolveMediaUrl(person.avatarUrl);
                    return av ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={person.userId}
                        src={av}
                        alt={person.displayName}
                        title={person.displayName}
                        className="h-4 w-4 rounded-full object-cover ring-1 ring-slate-950"
                      />
                    ) : (
                      <span
                        key={person.userId}
                        title={person.displayName}
                        style={{
                          backgroundColor: person.accentColor || "#38bdf8",
                        }}
                        className="flex h-4 w-4 items-center justify-center rounded-full font-mono text-[8px] font-bold text-slate-950 ring-1 ring-slate-950"
                      >
                        {computeInitials(person.displayName).slice(0, 1)}
                      </span>
                    );
                  })}
                  {occupants.length > 3 ? (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 font-mono text-[8px] font-bold text-sky-200 ring-1 ring-slate-950">
                      +{occupants.length - 3}
                    </span>
                  ) : null}
                </span>
              ) : null}

              {hasLiveStream ? (
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[9px] font-bold ${
                    isActive
                      ? "bg-slate-950/85 text-rose-300"
                      : "bg-rose-500/85 text-white"
                  }`}
                >
                  LIVE
                </span>
              ) : null}

              {!isActive && unread > 0 ? (
                <span className="rounded-full bg-sky-400 px-1.5 py-0.2 font-mono text-[10px] font-bold text-slate-950 shadow-[0_0_10px_rgba(56,189,248,0.6)]">
                  {unread}
                </span>
              ) : null}
            </button>
          );
        })}

        {server && canManageChannels ? (
          <button
            type="button"
            onClick={onOpenServerManage}
            title="Добавить или удалить комнату"
            aria-label="Управление комнатами"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/8 text-sky-200 hover:border-sky-300/45 hover:bg-sky-400/20 hover:text-white"
          >
            <PlusIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </nav>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenProfile}
          title="Открыть свой профиль и карточку"
          className="flex items-center gap-2.5 rounded-full border border-white/18 bg-white/9 py-1 pr-3.5 pl-1.5 transition-all hover:border-sky-300/50 hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          <span className="relative">
            {userAvatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={userAvatar}
                alt={user.displayName}
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <span
                style={{
                  backgroundImage: `linear-gradient(135deg, ${user.accentColor}, #6366f1)`,
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full font-display text-[11px] font-bold text-white"
              >
                {computeInitials(user.displayName)}
              </span>
            )}
            <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e1930] bg-emerald-400" />
          </span>
          <div className="hidden text-left sm:block">
            <p className="max-w-28 truncate font-display text-xs leading-tight font-semibold text-white">
              {user.displayName}
            </p>
            <p className="max-w-28 truncate font-mono text-[10px] leading-tight text-sky-300">
              @{user.username ?? "profile"}
            </p>
          </div>
        </button>
      </div>
    </header>
  );
}
