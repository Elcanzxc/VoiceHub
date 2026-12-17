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
import { ActiveCallMiniBar } from "@/components/voice/ActiveCallMiniBar";
import { VoiceStage } from "@/components/VoiceStage";
import { BRAND } from "@/config/brand";
import { useSignalR } from "@/hooks/useSignalR";
import { useVoiceRoom } from "@/hooks/useVoiceRoom";
import { voiceApi } from "@/lib/voiceApi";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { useVoiceStore } from "@/store/voiceStore";
import { useWorkspaceStore } from "@/store/workspaceStore";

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

  const onlineUsersByServer = useChatStore((s) => s.onlineUsersByServer);
  const unreadByChannel = useChatStore((s) => s.unreadByChannel);
  const loadChannelData = useChatStore((s) => s.loadChannelData);
  const markChannelRead = useChatStore((s) => s.markChannelRead);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const setEditingMessage = useChatStore((s) => s.setEditingMessage);
  const resetChat = useChatStore((s) => s.resetChat);

  const activeCall = useVoiceStore((s) => s.activeCall);
  const callStatus = useVoiceStore((s) => s.callStatus);
  const isMicMuted = useVoiceStore((s) => s.isMicMuted);
  const voicePresenceByServer = useVoiceStore((s) => s.voicePresenceByServer);
  const applyServerVoicePresence = useVoiceStore((s) => s.applyServerVoicePresence);
  const resetVoiceSession = useVoiceStore((s) => s.resetVoiceSession);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [addServerTab, setAddServerTab] = useState<"create" | "join" | null>(null);
  const [isManageServerOpen, setIsManageServerOpen] = useState(false);

  const isRealtimeReady = Boolean(accessToken && user?.isProfileCompleted);
  const realtime = useSignalR({
    token: accessToken,
    currentUserId: user?.id ?? null,
    enabled: isRealtimeReady,
  });
  const voice = useVoiceRoom({
    token: accessToken,
    enabled: isRealtimeReady,
  });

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
    if (accessToken && activeServer) {
      void voiceApi
        .getServerVoicePresence(accessToken, activeServer.id)
        .then((snapshot) => applyServerVoicePresence(snapshot))
        .catch(() => {});
    }
  }, [accessToken, activeServer, applyServerVoicePresence]);

  useEffect(() => {
    if (accessToken && activeChannel) {
      void loadChannelData(accessToken, activeChannel.id);
      markChannelRead(activeChannel.id);
    }
  }, [accessToken, activeChannel, loadChannelData, markChannelRead]);

  useEffect(() => {
    if (activeServer && activeChannel) {
      window.desktopBridge?.setWindowTitle(
        `${activeServer.name} · ${activeChannel.name}`
      );
    } else {
      window.desktopBridge?.setWindowTitle("");
    }
  }, [activeServer, activeChannel]);

  const activeServerOnlineIds = useMemo(
    () => (activeServer ? (onlineUsersByServer[activeServer.id] ?? []) : []),
    [activeServer, onlineUsersByServer]
  );

  const activeServerVoicePresence = useMemo(
    () => (activeServer ? (voicePresenceByServer[activeServer.id] ?? []) : []),
    [activeServer, voicePresenceByServer]
  );

  const handleLogout = useCallback(() => {
    setIsProfileOpen(false);
    setIsManageServerOpen(false);
    setAddServerTab(null);
    void voice.leaveRoom();
    resetVoiceSession();
    resetChat();
    resetWorkspace();
    logout();
  }, [logout, resetChat, resetVoiceSession, resetWorkspace, voice]);

  const showFloatingCallBar =
    activeCall !== null && activeCall.channelId !== activeChannel?.id;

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
        <div className="aurora-canvas flex h-screen w-screen flex-col gap-3 overflow-hidden p-3.5 text-sky-50">
          <ChannelList
            server={activeServer}
            channels={activeServer?.channels ?? []}
            activeChannelId={activeChannel?.id ?? null}
            activeVoiceCallChannelId={activeCall?.channelId ?? null}
            voicePresence={activeServerVoicePresence}
            unreadByChannel={unreadByChannel}
            onlineCount={activeServerOnlineIds.length}
            user={user}
            onSelectChannel={(id) => {
              setReplyingTo(null);
              setEditingMessage(null);
              selectChannel(id);
            }}
            onOpenServerManage={() => setIsManageServerOpen(true)}
            onOpenProfile={() => setIsProfileOpen(true)}
          />

          {showFloatingCallBar && activeCall ? (
            <ActiveCallMiniBar
              activeCall={activeCall}
              callStatus={callStatus}
              isMicMuted={isMicMuted}
              onReturnToStage={() => {
                selectServer(activeCall.serverId);
                selectChannel(activeCall.channelId);
              }}
              onToggleMic={() => void voice.toggleMic()}
              onLeaveCall={() => void voice.leaveRoom()}
            />
          ) : null}

          <div className="flex min-h-0 flex-1 gap-3.5">
            <ServerSidebar
              servers={servers}
              activeServerId={activeServer?.id ?? null}
              onlineUsersByServer={onlineUsersByServer}
              onSelectServer={(id) => {
                setReplyingTo(null);
                setEditingMessage(null);
                selectServer(id);
              }}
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
                      server={activeServer}
                      channel={activeChannel}
                      currentUser={user}
                      voice={voice}
                    />
                  ) : null}

                  <ChatFeed
                    key={activeChannel.id}
                    token={accessToken}
                    server={activeServer}
                    channel={activeChannel}
                    currentUserId={user.id}
                    compact={activeChannel.kind === "voice"}
                    realtime={realtime}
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
