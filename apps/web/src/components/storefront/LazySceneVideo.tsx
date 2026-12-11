"use client";

import { useEffect, useRef, useState } from "react";

interface LazySceneVideoProps {
  src: string;
  poster: string;
  label: string;
  className?: string;
}

/**
 * Visibility-aware video player:
 * - Shows only the poster until the container nears the viewport AND playback is allowed.
 * - Plays only while visible and the tab is active; pauses otherwise to save GPU decoding.
 * - Respects prefers-reduced-motion (starts paused) and offers a pause/play control.
 * - Falls back to the poster if the video fails to load.
 */
export function LazySceneVideo({ src, poster, label, className = "" }: LazySceneVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reduced motion: start paused, the viewer can opt in
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      queueMicrotask(() => setPaused(true));
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.isIntersecting);
      },
      { rootMargin: "150px 0px", threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Only fetch the video once it is both near the viewport and allowed to play
  useEffect(() => {
    if (isVisible && !paused) queueMicrotask(() => setShouldLoad(true));
  }, [isVisible, paused]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad) return;

    const sync = () => {
      if (isVisible && !paused && !document.hidden) {
        video.play().catch(() => { });
      } else {
        video.pause();
      }
    };

    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [isVisible, shouldLoad, paused]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 shadow-2xl ${className}`}
    >
      <video
        ref={videoRef}
        src={shouldLoad && !failed ? src : undefined}
        poster={poster}
        loop
        muted
        playsInline
        preload="none"
        disablePictureInPicture
        aria-label={label}
        onError={() => setFailed(true)}
        className="aspect-video w-full object-cover opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />

      {!failed && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? `Play video: ${label}` : `Pause video: ${label}`}
          aria-pressed={paused}
          className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full border border-antique-gold/40 bg-obsidian/70 text-antique-gold backdrop-blur-sm transition-colors hover:border-antique-gold hover:text-candlelight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
            {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 2.5h3v11H4zm5 0h3v11H9z" />}
          </svg>
        </button>
      )}
    </div>
  );
}