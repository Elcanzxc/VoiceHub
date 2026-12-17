"use client";

import { useEffect, useRef } from "react";
import type { VideoTrack } from "livekit-client";

interface LiveVideoViewProps {
  readonly track: VideoTrack;
  readonly className?: string;
  readonly mirror?: boolean;
}

export function LiveVideoView({
  track,
  className = "h-full w-full object-contain",
  mirror = false,
}: LiveVideoViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) {
      return;
    }
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className={`${className} ${mirror ? "-scale-x-100" : ""}`}
    />
  );
}
