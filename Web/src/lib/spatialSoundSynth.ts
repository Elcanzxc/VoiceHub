export type SpatialCueKind =
  | "join"
  | "leave"
  | "mute"
  | "unmute"
  | "stream";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (!sharedAudioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      sharedAudioCtx = new Ctx();
    }
  }
  if (sharedAudioCtx?.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Пространственные стеклянные звуковые сигналы на чистом Web Audio API (без внешних аудиофайлов).
 */
export function playSpatialCue(kind: SpatialCueKind, deafened = false): void {
  if (deafened && kind !== "unmute") {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const tones: Record<SpatialCueKind, readonly [number, number]> = {
    join: [523.25, 659.25],
    leave: [493.88, 369.99],
    mute: [440, 349.23],
    unmute: [392, 523.25],
    stream: [587.33, 880],
  };

  const [f1, f2] = tones[kind];
  const now = ctx.currentTime;

  [f1, f2].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.065);

    gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
    gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.065 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + idx * 0.065);
    osc.stop(now + idx * 0.065 + 0.17);
  });
}
