"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons/SpatialIcons";
import { useWorkspaceStore } from "@/store/workspaceStore";

const SERVER_GRADIENTS = [
  { from: "#38BDF8", to: "#818CF8", label: "Аврора" },
  { from: "#34D399", to: "#0EA5E9", label: "Изумруд" },
  { from: "#F472B6", to: "#8B5CF6", label: "Неон" },
  { from: "#FBBF24", to: "#F97316", label: "Янтарь" },
  { from: "#22D3EE", to: "#3B82F6", label: "Лёд" },
] as const;

interface ServerJoinCreateModalProps {
  readonly token: string;
  readonly initialTab?: "create" | "join";
  readonly onClose: () => void;
}

export function ServerJoinCreateModal({
  token,
  initialTab = "create",
  onClose,
}: ServerJoinCreateModalProps) {
  const [mode, setMode] = useState<"create" | "join">(initialTab);
  const [serverName, setServerName] = useState("");
  const [gradientIdx, setGradientIdx] = useState(0);
  const [inviteCode, setInviteCode] = useState("");

  const isMutating = useWorkspaceStore((s) => s.isMutating);
  const error = useWorkspaceStore((s) => s.error);
  const createServer = useWorkspaceStore((s) => s.createServer);
  const joinServer = useWorkspaceStore((s) => s.joinServer);
  const clearWorkspaceError = useWorkspaceStore((s) => s.clearWorkspaceError);

  useEffect(() => {
    clearWorkspaceError();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [clearWorkspaceError, onClose]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mode === "create") {
      const preset = SERVER_GRADIENTS[gradientIdx];
      const created = await createServer(token, serverName, preset.from, preset.to);
      if (created) {
        onClose();
      }
    } else {
      const joined = await joinServer(token, inviteCode);
      if (joined) {
        onClose();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Создать сервер или войти по инвайт-коду"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
    >
      <div className="liquid-glass w-full max-w-md space-y-4 rounded-3xl p-6 text-sky-50">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            Новое пространство
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 hover:bg-white/20"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/15 bg-white/6 p-1">
          <button
            type="button"
            onClick={() => {
              clearWorkspaceError();
              setMode("create");
            }}
            className={`rounded-full py-2 font-display text-xs font-semibold transition-all ${
              mode === "create"
                ? "bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950"
                : "text-sky-100/80 hover:text-white"
            }`}
          >
            Создать свой сервер
          </button>
          <button
            type="button"
            onClick={() => {
              clearWorkspaceError();
              setMode("join");
            }}
            className={`rounded-full py-2 font-display text-xs font-semibold transition-all ${
              mode === "join"
                ? "bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950"
                : "text-sky-100/80 hover:text-white"
            }`}
          >
            Войти по коду друга
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-2.5 text-xs text-rose-100 select-text"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "create" ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="srv-name" className="block text-xs font-medium text-sky-100/90">
                  Название сервера
                </label>
                <input
                  id="srv-name"
                  type="text"
                  value={serverName}
                  onChange={(e) => setServerName(e.target.value)}
                  minLength={2}
                  maxLength={48}
                  required
                  placeholder="Например: Ночной Сквад"
                  className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-xs text-white placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-sky-100/90">
                  Оттенок стеклянной эмблемы
                </span>
                <div className="flex items-center gap-2.5">
                  {SERVER_GRADIENTS.map((g, index) => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => setGradientIdx(index)}
                      title={g.label}
                      aria-label={`Градиент ${g.label}`}
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                      }}
                      className={`h-8 w-8 rounded-full transition-transform ${
                        gradientIdx === index
                          ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0b1226]"
                          : "opacity-75 hover:opacity-100"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="srv-invite" className="block text-xs font-medium text-sky-100/90">
                Инвайт-код сервера
              </label>
              <input
                id="srv-invite"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                required
                placeholder="VH-7K9P2M"
                className="h-11 w-full rounded-2xl border border-white/20 bg-white/10 px-4 text-center font-mono text-sm tracking-widest text-white uppercase placeholder:tracking-normal placeholder:text-sky-200/45 focus:border-sky-300 focus:outline-none select-text"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isMutating}
            className="h-11 w-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 font-display text-xs font-bold text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.35)] hover:scale-[1.01] disabled:opacity-50"
          >
            {isMutating
              ? "Выполняем..."
              : mode === "create"
                ? "Создать сервер и получить инвайт"
                : "Присоединиться к серверу"}
          </button>
        </form>
      </div>
    </div>
  );
}
