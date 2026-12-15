"use client";

import { useRef } from "react";
import { CameraUploadIcon } from "@/components/icons/SpatialIcons";
import { computeInitials, resolveMediaUrl } from "@/lib/apiClient";
import type { UserProfileDto } from "@/types/contracts";

interface ProfileCardPreviewProps {
  readonly user: UserProfileDto;
  readonly displayName: string;
  readonly username: string;
  readonly bio: string;
  readonly accentColor: string;
  readonly onUploadImage: (kind: "avatar" | "banner", file: File) => Promise<boolean>;
  readonly onRemoveImage: (kind: "avatar" | "banner") => Promise<boolean>;
}

export function ProfileCardPreview({
  user,
  displayName,
  username,
  bio,
  accentColor,
  onUploadImage,
  onRemoveImage,
}: ProfileCardPreviewProps) {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const avatarSrc = resolveMediaUrl(user.avatarUrl);
  const bannerSrc = resolveMediaUrl(user.bannerUrl);

  const handleFileChange = async (
    kind: "avatar" | "banner",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    await onUploadImage(kind, file);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/18 bg-slate-950/45">
      <div
        className="relative h-28 w-full bg-cover bg-center"
        style={
          bannerSrc
            ? { backgroundImage: `url("${bannerSrc}")` }
            : {
                backgroundImage: `linear-gradient(135deg, ${accentColor}66 0%, #1e1b4b 100%)`,
              }
        }
      >
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md hover:bg-slate-900/80"
          >
            <CameraUploadIcon className="h-3.5 w-3.5" />
            <span>Фон карточки</span>
          </button>
          {user.bannerUrl ? (
            <button
              type="button"
              onClick={() => void onRemoveImage("banner")}
              className="rounded-full border border-white/20 bg-slate-950/65 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/30"
            >
              Сброс
            </button>
          ) : null}
        </div>
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => void handleFileChange("banner", e)}
          className="hidden"
        />
      </div>

      <div className="px-4 pb-4">
        <div className="-mt-9 flex items-end justify-between gap-3">
          <div className="relative">
            {avatarSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarSrc}
                alt={displayName}
                className="h-18 w-18 rounded-full border-4 border-[#0b1226] object-cover shadow-lg"
              />
            ) : (
              <div
                style={{
                  backgroundImage: `linear-gradient(135deg, ${accentColor}, #6366f1)`,
                }}
                className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-[#0b1226] font-display text-lg font-bold text-white shadow-lg"
              >
                {computeInitials(displayName || username || "VH")}
              </div>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Загрузить фото аватарки"
              title="Загрузить свою аватарку"
              className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-sky-400 text-slate-950 shadow-md hover:scale-105"
            >
              <CameraUploadIcon className="h-3.5 w-3.5" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleFileChange("avatar", e)}
              className="hidden"
            />
          </div>

          {user.avatarUrl ? (
            <button
              type="button"
              onClick={() => void onRemoveImage("avatar")}
              className="text-[11px] text-sky-200/70 hover:text-rose-200"
            >
              Удалить аватарку
            </button>
          ) : null}
        </div>

        <div className="mt-2.5">
          <p className="font-display text-base font-bold text-white">
            {displayName || "Ваш никнейм"}
          </p>
          <p className="font-mono text-xs text-sky-300">
            @{username || "username"}
          </p>
          {bio ? (
            <p className="mt-1.5 text-xs text-sky-100/80">{bio}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
