"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { API_BASE_URL } from "@/lib/apiClient";
import { useChatStore } from "@/store/chatStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type {
  ChatMessageDto,
  ChatReactionKey,
  MessageDeletedEventDto,
  PresenceSnapshotDto,
  SendMessageRequest,
  TypingEventDto,
} from "@/types/contracts";

interface UseSignalROptions {
  readonly token: string | null;
  readonly currentUserId: string | null;
  readonly enabled: boolean;
}

export interface ChatRealtimeController {
  sendMessage: (request: SendMessageRequest) => Promise<boolean>;
  editMessage: (messageId: string, content: string) => Promise<boolean>;
  deleteMessage: (messageId: string) => Promise<boolean>;
  toggleReaction: (messageId: string, key: ChatReactionKey) => Promise<void>;
  togglePin: (messageId: string) => Promise<void>;
  sendTyping: (channelId: string) => void;
}

export function useSignalR({
  token,
  currentUserId,
  enabled,
}: UseSignalROptions): ChatRealtimeController {
  const connectionRef = useRef<HubConnection | null>(null);
  const joinedServersRef = useRef<Set<string>>(new Set());
  const lastTypingSentAtRef = useRef<number>(0);

  const servers = useWorkspaceStore((s) => s.servers);

  useEffect(() => {
    const timer = window.setInterval(() => {
      useChatStore.getState().pruneTyping();
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!enabled || !token) {
      return;
    }

    let disposed = false;
    const joinedSet = joinedServersRef.current;
    joinedSet.clear();

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/chat`, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (ctx) =>
          Math.min(1000 * 2 ** Math.min(ctx.previousRetryCount, 4), 15000),
      })
      .configureLogging(LogLevel.Warning)
      .build();

    connectionRef.current = connection;

    connection.on("MessageReceived", (msg: ChatMessageDto) => {
      const activeChannelId = useWorkspaceStore.getState().activeChannelId;
      useChatStore.getState().receiveMessage(msg, activeChannelId, currentUserId);
    });

    connection.on("MessageUpdated", (msg: ChatMessageDto) => {
      useChatStore.getState().applyMessageUpdated(msg);
    });

    connection.on("MessageDeleted", (payload: MessageDeletedEventDto) => {
      useChatStore.getState().applyMessageDeleted(payload);
    });

    connection.on("UserTyping", (payload: TypingEventDto) => {
      useChatStore.getState().recordTyping(payload, currentUserId);
    });

    connection.on("PresenceUpdated", (payload: PresenceSnapshotDto) => {
      useChatStore.getState().applyPresence(payload);
    });

    connection.on("WorkspaceChanged", () => {
      void useWorkspaceStore.getState().loadServers(token);
    });

    connection.onreconnecting(() => {
      if (!disposed) {
        useChatStore.getState().setConnectionStatus("reconnecting");
      }
    });

    connection.onreconnected(() => {
      if (!disposed) {
        useChatStore.getState().setConnectionStatus("connected");
        for (const srv of useWorkspaceStore.getState().servers) {
          void connection.invoke("JoinServerGroupAsync", srv.id).catch(() => {});
        }
        const activeCh = useWorkspaceStore.getState().activeChannelId;
        if (activeCh) {
          void useChatStore.getState().loadChannelData(token, activeCh);
        }
      }
    });

    connection.onclose(() => {
      if (!disposed) {
        useChatStore.getState().setConnectionStatus("disconnected");
      }
    });

    useChatStore.getState().setConnectionStatus("connecting");
    void connection
      .start()
      .then(() => {
        if (!disposed) {
          useChatStore.getState().setConnectionStatus("connected");
          for (const srv of useWorkspaceStore.getState().servers) {
            joinedSet.add(srv.id);
            void connection.invoke("JoinServerGroupAsync", srv.id).catch(() => {});
          }
        }
      })
      .catch(() => {
        if (!disposed) {
          useChatStore.getState().setConnectionStatus("disconnected");
        }
      });

    return () => {
      disposed = true;
      connectionRef.current = null;
      joinedSet.clear();
      void connection.stop();
    };
  }, [enabled, token, currentUserId]);

  useEffect(() => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    for (const srv of servers) {
      if (!joinedServersRef.current.has(srv.id)) {
        joinedServersRef.current.add(srv.id);
        void conn.invoke("JoinServerGroupAsync", srv.id).catch(() => {});
      }
    }
  }, [servers]);

  const sendMessage = useCallback(async (request: SendMessageRequest) => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      useChatStore
        .getState()
        .setChatError("Соединение с живым чатом ещё устанавливается.");
      return false;
    }
    try {
      const created = await conn.invoke<ChatMessageDto>("SendMessageAsync", request);
      const activeCh = useWorkspaceStore.getState().activeChannelId;
      useChatStore.getState().receiveMessage(created, activeCh, currentUserId);
      return true;
    } catch (err) {
      useChatStore
        .getState()
        .setChatError(extractHubError(err, "Не удалось отправить сообщение."));
      return false;
    }
  }, [currentUserId]);

  const editMessage = useCallback(async (messageId: string, content: string) => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return false;
    }
    try {
      const updated = await conn.invoke<ChatMessageDto>("EditMessageAsync", {
        messageId,
        content,
      });
      useChatStore.getState().applyMessageUpdated(updated);
      return true;
    } catch (err) {
      useChatStore
        .getState()
        .setChatError(extractHubError(err, "Не удалось изменить сообщение."));
      return false;
    }
  }, []);

  const deleteMessage = useCallback(async (messageId: string) => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return false;
    }
    try {
      await conn.invoke("DeleteMessageAsync", messageId);
      return true;
    } catch (err) {
      useChatStore
        .getState()
        .setChatError(extractHubError(err, "Не удалось удалить сообщение."));
      return false;
    }
  }, []);

  const toggleReaction = useCallback(
    async (messageId: string, key: ChatReactionKey) => {
      const conn = connectionRef.current;
      if (!conn || conn.state !== HubConnectionState.Connected) {
        return;
      }
      try {
        await conn.invoke("ToggleReactionAsync", messageId, key);
      } catch {
        // Ошибка реакции игнорируется без сбоя интерфейса.
      }
    },
    []
  );

  const togglePin = useCallback(async (messageId: string) => {
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    try {
      await conn.invoke("TogglePinMessageAsync", messageId);
    } catch (err) {
      useChatStore
        .getState()
        .setChatError(extractHubError(err, "Недостаточно прав для закрепления."));
    }
  }, []);

  const sendTyping = useCallback((channelId: string) => {
    const now = Date.now();
    if (now - lastTypingSentAtRef.current < 2000) {
      return;
    }
    const conn = connectionRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    lastTypingSentAtRef.current = now;
    void conn.invoke("SendTypingAsync", channelId).catch(() => {});
  }, []);

  return {
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    sendTyping,
  };
}

function extractHubError(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    const marker = "HubException:";
    const idx = err.message.indexOf(marker);
    if (idx >= 0) {
      return err.message.slice(idx + marker.length).trim();
    }
    return err.message;
  }
  return fallback;
}
