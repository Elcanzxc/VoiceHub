"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import { API_BASE_URL } from "@/lib/apiClient";
import { useVoiceStore } from "@/store/voiceStore";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type {
  ServerVoicePresenceDto,
  UpdateVoiceStateRequest,
} from "@/types/contracts";

interface UseVoicePresenceOptions {
  readonly token: string | null;
  readonly enabled: boolean;
}

export interface VoicePresenceSignalController {
  reportVoiceState: (state: UpdateVoiceStateRequest) => Promise<void>;
  reportVoiceLeave: () => Promise<void>;
}

export function useVoicePresenceHub({
  token,
  enabled,
}: UseVoicePresenceOptions): VoicePresenceSignalController {
  const connRef = useRef<HubConnection | null>(null);
  const watchedServersRef = useRef<Set<string>>(new Set());
  const latestStateRef = useRef<UpdateVoiceStateRequest | null>(null);

  const servers = useWorkspaceStore((s) => s.servers);

  useEffect(() => {
    if (!enabled || !token) {
      return;
    }

    let disposed = false;
    const watched = watchedServersRef.current;
    watched.clear();

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}/hubs/voice`, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (ctx) =>
          Math.min(1000 * 2 ** Math.min(ctx.previousRetryCount, 4), 15000),
      })
      .configureLogging(LogLevel.Warning)
      .build();

    connRef.current = connection;

    connection.on("VoicePresenceUpdated", (payload: ServerVoicePresenceDto) => {
      if (!disposed) {
        useVoiceStore.getState().applyServerVoicePresence(payload);
      }
    });

    connection.onreconnected(() => {
      if (disposed) {
        return;
      }
      for (const srv of useWorkspaceStore.getState().servers) {
        void connection.invoke("JoinServerVoiceWatchAsync", srv.id).catch(() => {});
      }
      if (latestStateRef.current) {
        void connection
          .invoke("JoinOrUpdateVoiceChannelAsync", latestStateRef.current)
          .catch(() => {});
      }
    });

    void connection
      .start()
      .then(() => {
        if (disposed) {
          return;
        }
        for (const srv of useWorkspaceStore.getState().servers) {
          watched.add(srv.id);
          void connection.invoke("JoinServerVoiceWatchAsync", srv.id).catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      disposed = true;
      connRef.current = null;
      watched.clear();
      void connection.stop();
    };
  }, [enabled, token]);

  useEffect(() => {
    const conn = connRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    for (const srv of servers) {
      if (!watchedServersRef.current.has(srv.id)) {
        watchedServersRef.current.add(srv.id);
        void conn.invoke("JoinServerVoiceWatchAsync", srv.id).catch(() => {});
      }
    }
  }, [servers]);

  const reportVoiceState = useCallback(async (state: UpdateVoiceStateRequest) => {
    latestStateRef.current = state;
    const conn = connRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    await conn.invoke("JoinOrUpdateVoiceChannelAsync", state).catch(() => {});
  }, []);

  const reportVoiceLeave = useCallback(async () => {
    latestStateRef.current = null;
    const conn = connRef.current;
    if (!conn || conn.state !== HubConnectionState.Connected) {
      return;
    }
    await conn.invoke("LeaveVoiceChannelAsync").catch(() => {});
  }, []);

  return { reportVoiceState, reportVoiceLeave };
}
