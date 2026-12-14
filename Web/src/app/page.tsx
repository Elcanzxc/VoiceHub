"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChannelList } from "@/components/ChannelList";
import { ChatFeed } from "@/components/ChatFeed";
import { DesktopGuard } from "@/components/DesktopGuard";
import { ServerSidebar } from "@/components/ServerSidebar";
import { VoiceStage } from "@/components/VoiceStage";
import {
  INITIAL_CHANNELS,
  INITIAL_MESSAGES,
  INITIAL_PARTICIPANTS,
  INITIAL_SERVERS,
} from "@/data/spatialPreviewData";
import type { PreviewChatMessage, PreviewParticipant } from "@/types/contracts";

export default function HomePage() {
  const [activeServerId, setActiveServerId] = useState(INITIAL_SERVERS[0].id);
  const [activeChannelId, setActiveChannelId] = useState(INITIAL_CHANNELS[0].id);
  const [participants, setParticipants] =
    useState<readonly PreviewParticipant[]>(INITIAL_PARTICIPANTS);
  const [messages, setMessages] =
    useState<readonly PreviewChatMessage[]>(INITIAL_MESSAGES);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(true);

  const activeServer = useMemo(
    () =>
      INITIAL_SERVERS.find((server) => server.id === activeServerId) ??
      INITIAL_SERVERS[0],
    [activeServerId]
  );

  const serverChannels = useMemo(
    () =>
      INITIAL_CHANNELS.filter((channel) => channel.serverId === activeServer.id),
    [activeServer.id]
  );

  const activeChannel = useMemo(
    () =>
      serverChannels.find((channel) => channel.id === activeChannelId) ??
      serverChannels[0] ??
      INITIAL_CHANNELS[0],
    [serverChannels, activeChannelId]
  );

  const channelMessages = useMemo(
    () => messages.filter((message) => message.channelId === activeChannel.id),
    [messages, activeChannel.id]
  );

  useEffect(() => {
    window.desktopBridge?.setWindowTitle(
      `${activeServer.name} · ${activeChannel.name}`
    );
  }, [activeServer.name, activeChannel.name]);

  const handleSelectServer = useCallback((serverId: string) => {
    setActiveServerId(serverId);
    const firstChannel = INITIAL_CHANNELS.find(
      (channel) => channel.serverId === serverId
    );
    if (firstChannel) {
      setActiveChannelId(firstChannel.id);
    }
  }, []);

  const handleChangeVolume = useCallback(
    (participantId: string, volume: number) => {
      setParticipants((prev) =>
        prev.map((person) =>
          person.id === participantId ? { ...person, volume } : person
        )
      );
    },
    []
  );

  const handleSendMessage = useCallback(
    (text: string) => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");

      const nextMessage: PreviewChatMessage = {
        id: `local-${now.getTime()}`,
        channelId: activeChannel.id,
        author: "Вы",
        authorColor: "#38BDF8",
        text,
        timestamp: `${hh}:${mm}`,
      };

      setMessages((prev) => [...prev, nextMessage]);
    },
    [activeChannel.id]
  );

  const handleToggleMic = useCallback(() => {
    setIsMicMuted((prev) => !prev);
  }, []);

  const handleToggleDeafen = useCallback(() => {
    setIsDeafened((prev) => !prev);
  }, []);

  const handleToggleScreenShare = useCallback(() => {
    setIsScreenSharing((prev) => !prev);
  }, []);

  const isVoiceChannel = activeChannel.kind === "voice";

  return (
    <DesktopGuard>
      <div className="aurora-canvas flex h-screen w-screen flex-col gap-3.5 overflow-hidden p-3.5 text-sky-50">
        <ChannelList
          serverName={activeServer.name}
          channels={serverChannels}
          activeChannelId={activeChannel.id}
          onSelectChannel={setActiveChannelId}
        />

        <div className="flex min-h-0 flex-1 gap-3.5">
          <ServerSidebar
            servers={INITIAL_SERVERS}
            activeServerId={activeServer.id}
            onSelectServer={handleSelectServer}
          />

          <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-3.5 lg:flex-row">
            {isVoiceChannel ? (
              <VoiceStage
                channelName={activeChannel.name}
                participants={participants}
                isMicMuted={isMicMuted}
                isDeafened={isDeafened}
                isScreenSharing={isScreenSharing}
                onToggleMic={handleToggleMic}
                onToggleDeafen={handleToggleDeafen}
                onToggleScreenShare={handleToggleScreenShare}
                onChangeVolume={handleChangeVolume}
              />
            ) : null}

            <ChatFeed
              channel={activeChannel}
              messages={channelMessages}
              compact={isVoiceChannel}
              onSendMessage={handleSendMessage}
            />
          </main>
        </div>
      </div>
    </DesktopGuard>
  );
}
