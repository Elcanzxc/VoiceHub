"use client";

import { useState } from "react";
import { ChannelList } from "@/components/ChannelList";
import { ChatFeed } from "@/components/ChatFeed";
import { ServerSidebar } from "@/components/ServerSidebar";
import type { PreviewChannelItem, PreviewServerItem } from "@/types/contracts";

const PREVIEW_SERVERS: readonly PreviewServerItem[] = [
  { id: "main-squad", name: "VoiceHub Squad", initials: "VH" },
  { id: "gaming-room", name: "Игровая комната", initials: "ИК" },
];

const PREVIEW_CHANNELS: readonly PreviewChannelItem[] = [
  { id: "general", name: "общий", kind: "text" },
  { id: "clips", name: "мемы-и-клипы", kind: "text" },
  { id: "lobby-voice", name: "Основная комната", kind: "voice" },
];

export default function HomePage() {
  const [activeServerId, setActiveServerId] = useState<string>(
    PREVIEW_SERVERS[0].id
  );
  const [activeChannelId, setActiveChannelId] = useState<string>(
    PREVIEW_CHANNELS[0].id
  );

  const activeServer =
    PREVIEW_SERVERS.find((server) => server.id === activeServerId) ??
    PREVIEW_SERVERS[0];

  const activeChannel =
    PREVIEW_CHANNELS.find((channel) => channel.id === activeChannelId) ??
    PREVIEW_CHANNELS[0];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-discord-rail text-zinc-100">
      <ServerSidebar
        servers={PREVIEW_SERVERS}
        activeServerId={activeServer.id}
        onSelectServer={setActiveServerId}
      />
      <ChannelList
        serverName={activeServer.name}
        channels={PREVIEW_CHANNELS}
        activeChannelId={activeChannel.id}
        onSelectChannel={setActiveChannelId}
      />
      <ChatFeed channel={activeChannel} />
    </div>
  );
}
