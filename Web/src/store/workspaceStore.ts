import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { apiJson } from "@/lib/apiClient";
import type {
  ChannelDto,
  ChannelKind,
  ServerDetailsDto,
} from "@/types/contracts";

export interface WorkspaceState {
  readonly servers: readonly ServerDetailsDto[];
  readonly activeServerId: string | null;
  readonly activeChannelId: string | null;
  readonly isLoading: boolean;
  readonly isMutating: boolean;
  readonly error: string | null;
}

export interface WorkspaceActions {
  loadServers: (token: string) => Promise<void>;
  selectServer: (serverId: string) => void;
  selectChannel: (channelId: string) => void;
  createServer: (
    token: string,
    name: string,
    accentFrom: string,
    accentTo: string
  ) => Promise<ServerDetailsDto | null>;
  joinServer: (token: string, inviteCode: string) => Promise<ServerDetailsDto | null>;
  createChannel: (
    token: string,
    serverId: string,
    name: string,
    kind: ChannelKind
  ) => Promise<ChannelDto | null>;
  deleteChannel: (token: string, serverId: string, channelId: string) => Promise<boolean>;
  setMemberRole: (
    token: string,
    serverId: string,
    memberUserId: string,
    role: "admin" | "member"
  ) => Promise<boolean>;
  clearWorkspaceError: () => void;
  resetWorkspace: () => void;
}

export type WorkspaceStore = WorkspaceState & WorkspaceActions;

export const useWorkspaceStore = create<WorkspaceStore>()(
  subscribeWithSelector((set, get) => ({
    servers: [],
    activeServerId: null,
    activeChannelId: null,
    isLoading: false,
    isMutating: false,
    error: null,

    loadServers: async (token) => {
      set({ isLoading: true, error: null });
      try {
        const list = await apiJson<readonly ServerDetailsDto[]>("/api/servers", {
          token,
        });
        const currentServerId = get().activeServerId;
        const nextServer =
          list.find((s) => s.id === currentServerId) ?? list[0] ?? null;
        const currentChannelId = get().activeChannelId;
        const nextChannel =
          nextServer?.channels.find((c) => c.id === currentChannelId) ??
          nextServer?.channels[0] ??
          null;

        set({
          servers: list,
          activeServerId: nextServer?.id ?? null,
          activeChannelId: nextChannel?.id ?? null,
          isLoading: false,
        });
      } catch (err) {
        set({
          isLoading: false,
          error:
            err instanceof Error ? err.message : "Не удалось загрузить серверы.",
        });
      }
    },

    selectServer: (serverId) => {
      const target = get().servers.find((s) => s.id === serverId);
      if (!target) {
        return;
      }
      set({
        activeServerId: target.id,
        activeChannelId: target.channels[0]?.id ?? null,
      });
    },

    selectChannel: (channelId) => set({ activeChannelId: channelId }),

    createServer: async (token, name, accentFrom, accentTo) => {
      set({ isMutating: true, error: null });
      try {
        const created = await apiJson<ServerDetailsDto>("/api/servers", {
          method: "POST",
          token,
          body: { name, accentFrom, accentTo },
        });
        set((state) => ({
          isMutating: false,
          servers: [...state.servers, created],
          activeServerId: created.id,
          activeChannelId: created.channels[0]?.id ?? null,
        }));
        return created;
      } catch (err) {
        set({
          isMutating: false,
          error:
            err instanceof Error ? err.message : "Не удалось создать сервер.",
        });
        return null;
      }
    },

    joinServer: async (token, inviteCode) => {
      set({ isMutating: true, error: null });
      try {
        const joined = await apiJson<ServerDetailsDto>("/api/servers/join", {
          method: "POST",
          token,
          body: { inviteCode },
        });
        set((state) => {
          const exists = state.servers.some((s) => s.id === joined.id);
          const nextServers = exists
            ? state.servers.map((s) => (s.id === joined.id ? joined : s))
            : [...state.servers, joined];

          return {
            isMutating: false,
            servers: nextServers,
            activeServerId: joined.id,
            activeChannelId: joined.channels[0]?.id ?? null,
          };
        });
        return joined;
      } catch (err) {
        set({
          isMutating: false,
          error:
            err instanceof Error ? err.message : "Не удалось войти по инвайт-коду.",
        });
        return null;
      }
    },

    createChannel: async (token, serverId, name, kind) => {
      set({ isMutating: true, error: null });
      try {
        const channel = await apiJson<ChannelDto>(
          `/api/servers/${serverId}/channels`,
          {
            method: "POST",
            token,
            body: { name, kind },
          }
        );
        set((state) => ({
          isMutating: false,
          servers: state.servers.map((s) =>
            s.id === serverId
              ? { ...s, channels: [...s.channels, channel] }
              : s
          ),
          activeChannelId: channel.id,
        }));
        return channel;
      } catch (err) {
        set({
          isMutating: false,
          error:
            err instanceof Error ? err.message : "Не удалось создать комнату.",
        });
        return null;
      }
    },

    deleteChannel: async (token, serverId, channelId) => {
      set({ isMutating: true, error: null });
      try {
        await apiJson<void>(`/api/servers/${serverId}/channels/${channelId}`, {
          method: "DELETE",
          token,
        });
        set((state) => {
          const updatedServers = state.servers.map((s) =>
            s.id === serverId
              ? { ...s, channels: s.channels.filter((c) => c.id !== channelId) }
              : s
          );
          const currentServer = updatedServers.find((s) => s.id === serverId);
          const nextChannelId =
            state.activeChannelId === channelId
              ? currentServer?.channels[0]?.id ?? null
              : state.activeChannelId;

          return {
            isMutating: false,
            servers: updatedServers,
            activeChannelId: nextChannelId,
          };
        });
        return true;
      } catch (err) {
        set({
          isMutating: false,
          error:
            err instanceof Error ? err.message : "Не удалось удалить комнату.",
        });
        return false;
      }
    },

    setMemberRole: async (token, serverId, memberUserId, role) => {
      set({ isMutating: true, error: null });
      try {
        const updatedServer = await apiJson<ServerDetailsDto>(
          `/api/servers/${serverId}/members/${memberUserId}/role`,
          {
            method: "PUT",
            token,
            body: { role },
          }
        );
        set((state) => ({
          isMutating: false,
          servers: state.servers.map((s) =>
            s.id === serverId ? updatedServer : s
          ),
        }));
        return true;
      } catch (err) {
        set({
          isMutating: false,
          error:
            err instanceof Error ? err.message : "Не удалось изменить права участника.",
        });
        return false;
      }
    },

    clearWorkspaceError: () => set({ error: null }),

    resetWorkspace: () =>
      set({
        servers: [],
        activeServerId: null,
        activeChannelId: null,
        isLoading: false,
        isMutating: false,
        error: null,
      }),
  }))
);
