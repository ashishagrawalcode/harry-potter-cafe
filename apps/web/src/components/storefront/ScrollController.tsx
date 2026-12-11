"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

gsap.registerPlugin(ScrollTrigger);

export function ScrollController() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const nativeProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgressRef.current = max > 0 ? window.scrollY / max : 0;
    };

    // Reduced motion: no smooth-scroll, but the 3D scene must still follow the page.
    if (prefersReducedMotion) {
      nativeProgress();
      window.addEventListener("scroll", nativeProgress, { passive: true });
      window.addEventListener("resize", nativeProgress);
      return () => {
        window.removeEventListener("scroll", nativeProgress);
        window.removeEventListener("resize", nativeProgress);
      };
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });

    lenis.on("scroll", ({ progress }: { progress: number }) => {
      scrollProgressRef.current = progress;
      ScrollTrigger.update();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Lazy videos and reveals change page height; keep ScrollTrigger measurements fresh.
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);

    return () => {
      clearTimeout(refreshTimer);
      ro.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return null;
}