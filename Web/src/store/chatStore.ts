import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { chatApi } from "@/lib/chatApi";
import type {
  ChatStore,
  HubConnectionStatus,
  TypingUserEntry,
} from "@/store/chatStoreTypes";

export type { ChatStore, HubConnectionStatus, TypingUserEntry };

const TYPING_TTL_MS = 3800;

export const useChatStore = create<ChatStore>()(
  subscribeWithSelector((set, get) => ({
    connectionStatus: "disconnected",
    messagesByChannel: {},
    hasMoreByChannel: {},
    pinnedByChannel: {},
    unreadByChannel: {},
    onlineUsersByServer: {},
    typingByChannel: {},
    loadingChannelId: null,
    loadingOlderChannelId: null,
    replyingTo: null,
    editingMessage: null,
    error: null,

    setConnectionStatus: (status) => set({ connectionStatus: status }),

    setChatError: (error) => set({ error }),

    loadChannelData: async (token, channelId) => {
      set({ loadingChannelId: channelId, error: null });
      try {
        const [history, pins] = await Promise.all([
          chatApi.getHistory(token, channelId, undefined, 50),
          chatApi.getPinned(token, channelId),
        ]);

        set((state) => ({
          loadingChannelId:
            state.loadingChannelId === channelId ? null : state.loadingChannelId,
          messagesByChannel: {
            ...state.messagesByChannel,
            [channelId]: history.messages,
          },
          hasMoreByChannel: {
            ...state.hasMoreByChannel,
            [channelId]: history.hasMore,
          },
          pinnedByChannel: {
            ...state.pinnedByChannel,
            [channelId]: pins,
          },
          unreadByChannel: {
            ...state.unreadByChannel,
            [channelId]: 0,
          },
        }));
      } catch (err) {
        set({
          loadingChannelId: null,
          error:
            err instanceof Error
              ? err.message
              : "Не удалось загрузить историю чата.",
        });
      }
    },

    loadOlderMessages: async (token, channelId) => {
      const existing = get().messagesByChannel[channelId] ?? [];
      const oldest = existing[0];
      if (!oldest || get().loadingOlderChannelId === channelId) {
        return;
      }

      set({ loadingOlderChannelId: channelId });
      try {
        const history = await chatApi.getHistory(token, channelId, oldest.id, 50);
        set((state) => {
          const current = state.messagesByChannel[channelId] ?? [];
          const seen = new Set(current.map((m) => m.id));
          const prepended = [
            ...history.messages.filter((m) => !seen.has(m.id)),
            ...current,
          ];
          return {
            loadingOlderChannelId: null,
            messagesByChannel: {
              ...state.messagesByChannel,
              [channelId]: prepended,
            },
            hasMoreByChannel: {
              ...state.hasMoreByChannel,
              [channelId]: history.hasMore,
            },
          };
        });
      } catch {
        set({ loadingOlderChannelId: null });
      }
    },

    markChannelRead: (channelId) =>
      set((state) =>
        !state.unreadByChannel[channelId]
          ? state
          : { unreadByChannel: { ...state.unreadByChannel, [channelId]: 0 } }
      ),

    receiveMessage: (message, activeChannelId, currentUserId) =>
      set((state) => {
        const list = state.messagesByChannel[message.channelId] ?? [];
        const exists = list.some((m) => m.id === message.id);
        const nextList = exists
          ? list.map((m) => (m.id === message.id ? message : m))
          : [...list, message];

        const prevUnread = state.unreadByChannel[message.channelId] ?? 0;
        const shouldCountUnread =
          !exists &&
          message.channelId !== activeChannelId &&
          message.authorId !== currentUserId;

        const typingList = (state.typingByChannel[message.channelId] ?? []).filter(
          (t) => t.userId !== message.authorId
        );

        return {
          messagesByChannel: {
            ...state.messagesByChannel,
            [message.channelId]: nextList,
          },
          unreadByChannel: shouldCountUnread
            ? { ...state.unreadByChannel, [message.channelId]: prevUnread + 1 }
            : state.unreadByChannel,
          typingByChannel: {
            ...state.typingByChannel,
            [message.channelId]: typingList,
          },
        };
      }),

    applyMessageUpdated: (message) =>
      set((state) => {
        const list = state.messagesByChannel[message.channelId] ?? [];
        const pins = (state.pinnedByChannel[message.channelId] ?? []).filter(
          (p) => p.id !== message.id
        );

        return {
          messagesByChannel: {
            ...state.messagesByChannel,
            [message.channelId]: list.map((m) =>
              m.id === message.id ? message : m
            ),
          },
          pinnedByChannel: {
            ...state.pinnedByChannel,
            [message.channelId]: message.isPinned ? [message, ...pins] : pins,
          },
        };
      }),

    applyMessageDeleted: ({ channelId, messageId }) =>
      set((state) => ({
        messagesByChannel: {
          ...state.messagesByChannel,
          [channelId]: (state.messagesByChannel[channelId] ?? []).filter(
            (m) => m.id !== messageId
          ),
        },
        pinnedByChannel: {
          ...state.pinnedByChannel,
          [channelId]: (state.pinnedByChannel[channelId] ?? []).filter(
            (p) => p.id !== messageId
          ),
        },
        replyingTo: state.replyingTo?.id === messageId ? null : state.replyingTo,
        editingMessage:
          state.editingMessage?.id === messageId ? null : state.editingMessage,
      })),

    applyPresence: ({ serverId, onlineUserIds }) =>
      set((state) => ({
        onlineUsersByServer: {
          ...state.onlineUsersByServer,
          [serverId]: onlineUserIds,
        },
      })),

    recordTyping: (payload, currentUserId) => {
      if (payload.userId === currentUserId) {
        return;
      }
      const expiresAt = Date.now() + TYPING_TTL_MS;
      set((state) => {
        const current = (state.typingByChannel[payload.channelId] ?? []).filter(
          (t) => t.userId !== payload.userId && t.expiresAt > Date.now()
        );
        return {
          typingByChannel: {
            ...state.typingByChannel,
            [payload.channelId]: [
              ...current,
              {
                userId: payload.userId,
                displayName: payload.displayName,
                expiresAt,
              },
            ],
          },
        };
      });
    },

    pruneTyping: () => {
      const now = Date.now();
      set((state) => {
        let changed = false;
        const next: Record<string, readonly TypingUserEntry[]> = {};
        for (const [chId, entries] of Object.entries(state.typingByChannel)) {
          const alive = entries.filter((e) => e.expiresAt > now);
          if (alive.length !== entries.length) {
            changed = true;
          }
          if (alive.length > 0) {
            next[chId] = alive;
          }
        }
        return changed ? { typingByChannel: next } : state;
      });
    },

    setReplyingTo: (message) => set({ replyingTo: message, editingMessage: null }),

    setEditingMessage: (message) =>
      set({ editingMessage: message, replyingTo: null }),

    resetChat: () =>
      set({
        connectionStatus: "disconnected",
        messagesByChannel: {},
        hasMoreByChannel: {},
        pinnedByChannel: {},
        unreadByChannel: {},
        onlineUsersByServer: {},
        typingByChannel: {},
        loadingChannelId: null,
        loadingOlderChannelId: null,
        replyingTo: null,
        editingMessage: null,
        error: null,
      }),
  }))
);
