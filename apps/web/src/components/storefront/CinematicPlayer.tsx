"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MagicalButton } from "@/components/ui/MagicalButton";

interface CinematicPlayerProps {
  onComplete: () => void;
}

const SAFETY_TIMEOUT_MS = 30000;

export function CinematicPlayer({ onComplete }: CinematicPlayerProps) {
  const [isFading, setIsFading] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  const completeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleFinish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setIsFading(true);
    try {
      sessionStorage.setItem("tfb_gateway_seen", "1");
    } catch {
      // Ignore storage failures in private browsing
    }
    completeTimer.current = setTimeout(onComplete, 550);
  }, [onComplete]);

  // Reduced motion: skip the film. Escape skips for everyone. Page scroll is locked while it plays.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      handleFinish();
      return;
    }

    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleFinish();
    };
    window.addEventListener("keydown", onKey);
    const safety = setTimeout(handleFinish, SAFETY_TIMEOUT_MS);

    return () => {
      html.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      clearTimeout(safety);
    };
  }, [handleFinish]);

  useEffect(
    () => () => {
      if (completeTimer.current) clearTimeout(completeTimer.current);
    },
    []
  );

  // Put keyboard focus on the skip control so Enter works immediately
  useEffect(() => {
    skipRef.current?.querySelector("button")?.focus();
  }, []);

  const tryPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    video
      .play()
      .then(() => setNeedsTap(false))
      .catch(() => setNeedsTap(true));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Entrance film"
      className={`fixed inset-0 z-50 bg-obsidian transition-opacity duration-500 ${isFading ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
    >
      <video
        ref={videoRef}
        src="/assets/videos/entrance/gateway-opening.mp4"
        poster="/assets/images/posters/gateway-poster.webp"
        autoPlay
        muted
        playsInline
        onLoadedMetadata={tryPlay}
        onEnded={handleFinish}
        onError={handleFinish}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (progressRef.current && v.duration > 0) {
            progressRef.current.style.transform = `scaleX(${Math.min(1, v.currentTime / v.duration)})`;
          }
        }}
        className="h-full w-full object-cover"
      />

      {/* Vignette and bottom fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(8,12,10,0.7)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-obsidian/80 to-transparent"
      />

      {needsTap && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-obsidian/55 backdrop-blur-sm">
          <p className="font-harry text-4xl text-candlelight md:text-5xl">The doors are waiting</p>
          <MagicalButton onClick={tryPlay} variant="primary" size="lg">
            Enter the hall
          </MagicalButton>
        </div>
      )}

      <div ref={skipRef} className="absolute right-6 bottom-8 z-20 md:right-10">
        <MagicalButton onClick={handleFinish} variant="outline" size="sm">
          Skip entrance
        </MagicalButton>
      </div>

      {/* Progress thread */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-20 h-[2px] bg-antique-gold/15"
      >
        <span
          ref={progressRef}
          className="block h-full w-full origin-left bg-gradient-to-r from-antique-gold/40 to-candlelight"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </div>
  );
}