"use client";

import { useSyncExternalStore } from "react";
import { LockShieldIcon } from "@/components/icons/SpatialIcons";
import { BRAND } from "@/config/brand";

interface DesktopGuardProps {
  children: React.ReactNode;
}

const emptySubscribe = () => () => {};

function getClientRuntimeState(): "desktop" | "browser" {
  const hasNativeShell = Boolean(
    window.__VOICEHUB_DESKTOP__?.isDesktopShell || window.chrome?.webview
  );

  if (hasNativeShell) {
    return "desktop";
  }

  if (process.env.NODE_ENV === "development") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("desktopPreview") === "1") {
      return "desktop";
    }
  }

  return "browser";
}

function getServerRuntimeState(): "pending" {
  return "pending";
}

export function DesktopGuard({ children }: DesktopGuardProps) {
  const runtime = useSyncExternalStore<"desktop" | "browser" | "pending">(
    emptySubscribe,
    getClientRuntimeState,
    getServerRuntimeState
  );

  if (runtime === "pending") {
    return <div className="aurora-canvas h-screen w-screen" />;
  }

  if (runtime === "browser") {
    return (
      <div className="aurora-canvas flex h-screen w-screen items-center justify-center p-6">
        <div className="liquid-glass max-w-md space-y-4 rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-400/15 text-sky-300">
            <LockShieldIcon className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <p className="font-mono text-xs tracking-wider text-sky-300 uppercase">
              {BRAND.name} · DesktopBridge Guard
            </p>
            <h1 className="font-display text-xl font-bold text-white">
              Доступно только в десктопном приложении
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-sky-100/80 select-text">
            Веб-интерфейс {BRAND.name} заблокирован для обычных браузеров. Запусти
            официальный клиент для Windows, чтобы подключиться к комнатам.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
