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
 * - Renders only the lightweight WebP poster until the container enters the viewport.
 * - Attaches `src` and plays only while visible and the browser tab is active.
 * - Pauses immediately when scrolled offscreen or tab is hidden to save GPU decoding.
 */
export function LazySceneVideo({
  src,
  poster,
  label,
  className = "",
}: LazySceneVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setIsVisible(visible);
        if (visible) {
          setShouldLoad(true);
        }
      },
      { rootMargin: "150px 0px", threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !shouldLoad) return;

    const syncPlayback = () => {
      if (isVisible && !document.hidden) {
        video.play().catch(() => {
          // Ignore autoplay rejections gracefully
        });
      } else {
        video.pause();
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [isVisible, shouldLoad]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 shadow-2xl ${className}`}
    >
      <video
        ref={videoRef}
        src={shouldLoad ? src : undefined}
        poster={poster}
        loop
        muted
        playsInline
        preload="none"
        aria-label={label}
        className="aspect-video w-full object-cover opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />
    </div>
  );
}
