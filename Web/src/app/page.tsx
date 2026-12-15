"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ProfileModal } from "@/components/auth/ProfileModal";
import { ChannelList } from "@/components/ChannelList";
import { ChatFeed } from "@/components/ChatFeed";
import { DesktopGuard } from "@/components/DesktopGuard";
import { EmptyWorkspaceCard } from "@/components/EmptyWorkspaceCard";
import { ServerJoinCreateModal } from "@/components/modals/ServerJoinCreateModal";
import { ServerManageModal } from "@/components/modals/ServerManageModal";
import { ServerSidebar } from "@/components/ServerSidebar";
import { VoiceStage } from "@/components/VoiceStage";
import { BRAND } from "@/config/brand";
import { computeInitials } from "@/lib/apiClient";
import { useAuthStore } from "@/store/authStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { PreviewChatMessage, PreviewParticipant } from "@/types/contracts";

export default function HomePage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const logout = useAuthStore((s) => s.logout);

  const servers = useWorkspaceStore((s) => s.servers);
  const activeServerId = useWorkspaceStore((s) => s.activeServerId);
  const activeChannelId = useWorkspaceStore((s) => s.activeChannelId);
  const loadServers = useWorkspaceStore((s) => s.loadServers);
  const selectServer = useWorkspaceStore((s) => s.selectServer);
  const selectChannel = useWorkspaceStore((s) => s.selectChannel);
  const resetWorkspace = useWorkspaceStore((s) => s.resetWorkspace);

  const [volumes, setVolumes] = useState<Readonly<Record<string, number>>>({});
  const [messages, setMessages] = useState<readonly PreviewChatMessage[]>([]);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [addServerTab, setAddServerTab] = useState<"create" | "join" | null>(null);
  const [isManageServerOpen, setIsManageServerOpen] = useState(false);

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (accessToken && user?.isProfileCompleted) {
      void loadServers(accessToken);
    }
  }, [accessToken, user?.isProfileCompleted, loadServers]);

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) ?? servers[0] ?? null,
    [servers, activeServerId]
  );

  const activeChannel = useMemo(
    () =>
      activeServer?.channels.find((c) => c.id === activeChannelId) ??
      activeServer?.channels[0] ??
      null,
    [activeServer, activeChannelId]
  );

  useEffect(() => {
    if (activeServer && activeChannel) {
      window.desktopBridge?.setWindowTitle(
        `${activeServer.name} · ${activeChannel.name}`
      );
    } else {
      window.desktopBridge?.setWindowTitle("");
    }
  }, [activeServer, activeChannel]);

  const stageParticipants: readonly PreviewParticipant[] = useMemo(() => {
    if (!activeServer) {
      return [];
    }
    return activeServer.members.map((member, index) => ({
      id: member.userId,
      name: member.displayName,
      initials: computeInitials(member.displayName),
      avatarUrl: member.avatarUrl,
      status: member.bio || (member.username ? `@${member.username}` : "В сети"),
      pingMs: 11 + index * 3,
      isSpeaking: index === 0 && !isMicMuted,
      isStreaming: index === 0 && isScreenSharing,
      volume: volumes[member.userId] ?? 100,
      avatarFrom: member.accentColor || "#38BDF8",
      avatarTo: "#6366F1",
    }));
  }, [activeServer, isMicMuted, isScreenSharing, volumes]);

  const channelMessages = useMemo(
    () =>
      activeChannel
        ? messages.filter((m) => m.channelId === activeChannel.id)
        : [],
    [messages, activeChannel]
  );

  const handleLogout = useCallback(() => {
    setIsProfileOpen(false);
    setIsManageServerOpen(false);
    setAddServerTab(null);
    resetWorkspace();
    logout();
  }, [logout, resetWorkspace]);

  const handleChangeVolume = useCallback((participantId: string, volume: number) => {
    setVolumes((prev) => ({ ...prev, [participantId]: volume }));
  }, []);

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!activeChannel || !user) {
        return;
      }
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      setMessages((prev) => [
        ...prev,
        {
          id: `local-${now.getTime()}`,
          channelId: activeChannel.id,
          author: user.displayName,
          authorColor: user.accentColor || "#38BDF8",
          text,
          timestamp: `${hh}:${mm}`,
        },
      ]);
    },
    [activeChannel, user]
  );

  return (
    <DesktopGuard>
      {isHydrating ? (
        <div className="aurora-canvas flex h-screen w-screen flex-col items-center justify-center gap-3 text-sky-100">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
          <p className="font-display text-xs tracking-wide text-sky-200/80">
            Подключаем {BRAND.name}...
          </p>
        </div>
      ) : !accessToken || !user ? (
        <AuthScreen />
      ) : !user.isProfileCompleted ? (
        <ProfileModal user={user} isOnboarding onLogout={handleLogout} />
      ) : (
        <div className="aurora-canvas flex h-screen w-screen flex-col gap-3.5 overflow-hidden p-3.5 text-sky-50">
          <ChannelList
            server={activeServer}
            channels={activeServer?.channels ?? []}
            activeChannelId={activeChannel?.id ?? null}
            user={user}
            onSelectChannel={selectChannel}
            onOpenServerManage={() => setIsManageServerOpen(true)}
            onOpenProfile={() => setIsProfileOpen(true)}
          />

          <div className="flex min-h-0 flex-1 gap-3.5">
            <ServerSidebar
              servers={servers}
              activeServerId={activeServer?.id ?? null}
              onSelectServer={selectServer}
              onOpenAddServer={() => setAddServerTab("create")}
            />

            <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-3.5 lg:flex-row">
              {!activeServer || !activeChannel ? (
                <EmptyWorkspaceCard
                  displayName={user.displayName}
                  onCreateServer={() => setAddServerTab("create")}
                  onJoinServer={() => setAddServerTab("join")}
                />
              ) : (
                <>
                  {activeChannel.kind === "voice" ? (
                    <VoiceStage
                      channelName={activeChannel.name}
                      participants={stageParticipants}
                      isMicMuted={isMicMuted}
                      isDeafened={isDeafened}
                      isScreenSharing={isScreenSharing}
                      onToggleMic={() => setIsMicMuted((v) => !v)}
                      onToggleDeafen={() => setIsDeafened((v) => !v)}
                      onToggleScreenShare={() => setIsScreenSharing((v) => !v)}
                      onChangeVolume={handleChangeVolume}
                    />
                  ) : null}

                  <ChatFeed
                    channel={activeChannel}
                    messages={channelMessages}
                    compact={activeChannel.kind === "voice"}
                    onSendMessage={handleSendMessage}
                  />
                </>
              )}
            </main>
          </div>

          {isProfileOpen ? (
            <ProfileModal
              user={user}
              isOnboarding={false}
              onClose={() => setIsProfileOpen(false)}
              onLogout={handleLogout}
            />
          ) : null}

          {addServerTab ? (
            <ServerJoinCreateModal
              token={accessToken}
              initialTab={addServerTab}
              onClose={() => setAddServerTab(null)}
            />
          ) : null}

          {isManageServerOpen && activeServer ? (
            <ServerManageModal
              token={accessToken}
              server={activeServer}
              currentUserId={user.id}
              onClose={() => setIsManageServerOpen(false)}
            />
          ) : null}
        </div>
      )}
    </DesktopGuard>
  );
}
