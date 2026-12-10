"use client";

import { create } from "zustand";

export type QualityProfile = "high" | "balanced" | "low";

export type SceneId =
  | "gateway"
  | "arrival"
  | "brewing"
  | "feast"
  | "spellbook"
  | "potion-lab"
  | "sorting"
  | "invitation";

/**
 * Mutable scroll progress ref read directly inside R3F useFrame loops
 * so scrolling never triggers React re-renders.
 */
export const scrollProgressRef = { current: 0 };

interface StorefrontState {
  activeScene: SceneId;
  quality: QualityProfile;
  isAudioMuted: boolean;
  hasUserInteracted: boolean;
  setActiveScene: (scene: SceneId) => void;
  setQuality: (quality: QualityProfile) => void;
  toggleAudio: () => void;
  markUserInteracted: () => void;
}

export const useStorefrontStore = create<StorefrontState>((set) => ({
  activeScene: "arrival",
  quality: "high",
  isAudioMuted: true,
  hasUserInteracted: false,
  setActiveScene: (activeScene) => set({ activeScene }),
  setQuality: (quality) => set({ quality }),
  toggleAudio: () =>
    set((state) => ({
      isAudioMuted: !state.isAudioMuted,
      hasUserInteracted: true,
    })),
  markUserInteracted: () => set({ hasUserInteracted: true }),
}));
