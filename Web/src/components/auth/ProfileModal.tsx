"use client";

import { useEffect, useState } from "react";
import { ProfileCardPreview } from "@/components/auth/ProfileCardPreview";
import { CloseIcon, LogOutIcon } from "@/components/icons/SpatialIcons";
import { useAuthStore } from "@/store/authStore";
import type { UserProfileDto } from "@/types/contracts";

const ACCENT_PRESETS = [
  "#38BDF8",
  "#818CF8",
  "#34D399",
  "#F472B6",
  "#FBBF24",
  "#A78BFA",
] as const;

interface ProfileModalProps {
  readonly user: UserProfileDto;
  readonly isOnboarding: boolean;
  readonly onClose?: () => void;
  readonly onLogout: () => void;
}

export function ProfileModal({
  user,
  isOnboarding,
  onClose,
  onLogout,
}: ProfileModalProps) {
  const suggestedUsername =
    user.username ??
    user.email
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "")
      .slice(0, 20);

  const [username, setUsername] = useState(suggestedUsername);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio);
  const [accentColor, setAccentColor] = useState(user.accentColor || "#38BDF8");

  const isSubmitting = useAuthStore((s) => s.isSubmitting);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);
  const saveProfile = useAuthStore((s) => s.saveProfile);
  const uploadProfileImage = useAuthStore((s) => s.uploadProfileImage);
  const removeProfileImage = useAuthStore((s) => s.removeProfileImage);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (isOnboarding || !onClose) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOnboarding, onClose]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await saveProfile({
      username,
      displayName,
      bio,
      accentColor,
    });
    if (ok && !isOnboarding && onClose) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isOnboarding ? "Создание профиля" : "Настройка профиля и карточки"}
      className={`flex items-center justify-center p-4 ${
        isOnboarding
          ? "aurora-canvas h-screen w-screen overflow-y-auto"
          : "fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md"
      }`}
    >
      <div className="liquid-glass w-full max-w-lg space-y-4 rounded-3xl p-6 text-sky-50">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {isOnboarding
                ? "Настройте свой профиль и карточку"
                : "Мой профиль и карточка"}
            </h2>
            <p className="text-xs text-sky-100/70">
              {isOnboarding
                ? "Придумайте уникальный @логин, никнейм и при желании поставьте своё фото"
                : user.email}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              title="Выйти из аккаунта"
              aria-label="Выйти из аккаунта"
              className="flex h-9 items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/25"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              <span>Выйти</span>
            </button>
            {!isOnboarding && onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть окно профиля"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 hover:bg-white/20"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        <ProfileCardPreview
          user={user}
          displayName={displayName}
          username={username}
          bio={bio}
          accentColor={accentColor}
          onUploadImage={uploadProfileImage}
          onRemoveImage={removeProfileImage}
        />

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-400/45 bg-rose-500/18 px-3.5 py-2.5 text-xs text-rose-100 select-text"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="prof-username" className="block text-xs font-medium text-sky-100/90">
                Логин (@username)
              </label>
              <input
                id="prof-username"
                type="text"
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ""))
                }
                minLength={3}
                maxLength={24}
                required
                placeholder="elcan"
                className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-xs text-white focus:border-sky-300 focus:outline-none select-text"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-display" className="block text-xs font-medium text-sky-100/90">
                Никнейм (видят друзья)
              </label>
              <input
                id="prof-display"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                minLength={1}
                maxLength={32}
                required
                placeholder="Эльджан"
                className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-xs text-white focus:border-sky-300 focus:outline-none select-text"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-bio" className="block text-xs font-medium text-sky-100/90">
              Подпись на карточке профиля
            </label>
            <input
              id="prof-bio"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={160}
              placeholder="Статус, любимая игра или короткая подпись..."
              className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 text-xs text-white focus:border-sky-300 focus:outline-none select-text"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-sky-100/80">Свечение:</span>
              {ACCENT_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Цвет карточки ${hex}`}
                  onClick={() => setAccentColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    accentColor.toUpperCase() === hex
                      ? "scale-115 ring-2 ring-white ring-offset-2 ring-offset-[#0b1226]"
                      : "opacity-80 hover:opacity-100"
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 px-5 py-2.5 font-display text-xs font-bold text-slate-950 shadow-[0_6px_20px_rgba(56,189,248,0.35)] hover:scale-[1.02] disabled:opacity-50"
            >
              {isSubmitting
                ? "Сохраняем..."
                : isOnboarding
                  ? "Готово — войти"
                  : "Сохранить профиль"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
