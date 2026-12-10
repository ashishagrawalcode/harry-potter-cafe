"use client";

import { useEffect } from "react";
import { useStorefrontStore } from "@/stores/useStorefrontStore";

/**
 * Persistent audio controller placeholder for Phase F2.
 * Respects browser autoplay policies: never plays audio before explicit user consent.
 */
export function AudioManager() {
  const isAudioMuted = useStorefrontStore((s) => s.isAudioMuted);
  const hasUserInteracted = useStorefrontStore((s) => s.hasUserInteracted);

  useEffect(() => {
    if (!hasUserInteracted || isAudioMuted) {
      return;
    }
    // Phase F3+ will wire ambient & SFX audio buffers from docs/asset-manifest.json
  }, [hasUserInteracted, isAudioMuted]);

  return null;
}
