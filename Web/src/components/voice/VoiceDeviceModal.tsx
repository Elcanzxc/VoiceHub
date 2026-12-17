"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons/SpatialIcons";
import { useVoiceStore } from "@/store/voiceStore";

interface VoiceDeviceModalProps {
  readonly onSwitchDevice: (
    kind: "audioinput" | "audiooutput" | "videoinput",
    deviceId: string
  ) => Promise<void>;
  readonly onClose: () => void;
}

export function VoiceDeviceModal({
  onSwitchDevice,
  onClose,
}: VoiceDeviceModalProps) {
  const [devices, setDevices] = useState<readonly MediaDeviceInfo[]>([]);

  const selectedMicId = useVoiceStore((s) => s.selectedMicId);
  const selectedSpeakerId = useVoiceStore((s) => s.selectedSpeakerId);
  const selectedCameraId = useVoiceStore((s) => s.selectedCameraId);
  const noiseSuppression = useVoiceStore((s) => s.noiseSuppression);
  const echoCancellation = useVoiceStore((s) => s.echoCancellation);
  const autoGainControl = useVoiceStore((s) => s.autoGainControl);
  const setAudioProcessing = useVoiceStore((s) => s.setAudioProcessing);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);

    if (navigator.mediaDevices?.enumerateDevices) {
      void navigator.mediaDevices
        .enumerateDevices()
        .then((list) => setDevices(list))
        .catch(() => {});
    }

    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const mics = devices.filter((d) => d.kind === "audioinput");
  const speakers = devices.filter((d) => d.kind === "audiooutput");
  const cameras = devices.filter((d) => d.kind === "videoinput");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Настройки звука и камеры"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass w-full max-w-md space-y-4 rounded-3xl p-6 text-sky-50"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Устройства и обработка звука
            </h2>
            <p className="text-xs text-sky-200/70">
              Переключение работает прямо во время звонка
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки устройств"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 hover:bg-white/20"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="dev-mic" className="block text-xs font-medium text-sky-100/90">
              Микрофон (ввод)
            </label>
            <select
              id="dev-mic"
              value={selectedMicId}
              onChange={(e) => void onSwitchDevice("audioinput", e.target.value)}
              className="h-10 w-full rounded-xl border border-white/20 bg-[#0d1730] px-3 text-xs text-white focus:border-sky-300 focus:outline-none"
            >
              <option value="">По умолчанию системы</option>
              {mics.map((m, idx) => (
                <option key={m.deviceId || idx} value={m.deviceId}>
                  {m.label || `Микрофон ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="dev-spk" className="block text-xs font-medium text-sky-100/90">
              Наушники / Динамики (вывод)
            </label>
            <select
              id="dev-spk"
              value={selectedSpeakerId}
              onChange={(e) => void onSwitchDevice("audiooutput", e.target.value)}
              className="h-10 w-full rounded-xl border border-white/20 bg-[#0d1730] px-3 text-xs text-white focus:border-sky-300 focus:outline-none"
            >
              <option value="">По умолчанию системы</option>
              {speakers.map((s, idx) => (
                <option key={s.deviceId || idx} value={s.deviceId}>
                  {s.label || `Аудиовыход ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="dev-cam" className="block text-xs font-medium text-sky-100/90">
              Веб-камера
            </label>
            <select
              id="dev-cam"
              value={selectedCameraId}
              onChange={(e) => void onSwitchDevice("videoinput", e.target.value)}
              className="h-10 w-full rounded-xl border border-white/20 bg-[#0d1730] px-3 text-xs text-white focus:border-sky-300 focus:outline-none"
            >
              <option value="">Камера по умолчанию</option>
              {cameras.map((c, idx) => (
                <option key={c.deviceId || idx} value={c.deviceId}>
                  {c.label || `Камера ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="liquid-glass-subtle space-y-2.5 rounded-2xl p-3.5">
          <p className="font-display text-xs font-semibold text-white">
            Цифровая очистка голоса (Opus DSP)
          </p>

          {[
            {
              label: "Шумоподавление (клавиатура и кулеры)",
              checked: noiseSuppression,
              onToggle: () =>
                setAudioProcessing({ noiseSuppression: !noiseSuppression }),
            },
            {
              label: "Эхоподавление",
              checked: echoCancellation,
              onToggle: () =>
                setAudioProcessing({ echoCancellation: !echoCancellation }),
            },
            {
              label: "Автоматическая регулировка громкости",
              checked: autoGainControl,
              onToggle: () =>
                setAudioProcessing({ autoGainControl: !autoGainControl }),
            },
          ].map((row) => (
            <label
              key={row.label}
              className="flex cursor-pointer items-center justify-between gap-3 text-xs text-sky-100/90"
            >
              <span>{row.label}</span>
              <input
                type="checkbox"
                checked={row.checked}
                onChange={row.onToggle}
                className="h-4 w-4 accent-sky-400"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
