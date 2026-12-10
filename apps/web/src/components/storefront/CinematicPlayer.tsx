"use client";

import { useState } from "react";
import { MagicalButton } from "@/components/ui/MagicalButton";

interface CinematicPlayerProps {
  onComplete: () => void;
}

export function CinematicPlayer({ onComplete }: CinematicPlayerProps) {
  const [isFading, setIsFading] = useState(false);

  const handleFinish = () => {
    if (isFading) return;
    setIsFading(true);
    try {
      sessionStorage.setItem("tfb_gateway_seen", "1");
    } catch {
      // Ignore storage failures in private browsing
    }
    setTimeout(onComplete, 550);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-end bg-obsidian transition-opacity duration-500 ${
        isFading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <video
        src="/assets/videos/entrance/gateway-opening.mp4"
        poster="/assets/images/posters/gateway-poster.webp"
        autoPlay
        muted
        playsInline
        onEnded={handleFinish}
        className="h-full w-full object-cover"
      />

      <div className="absolute right-8 bottom-8 z-10">
        <MagicalButton onClick={handleFinish} variant="outline">
          Skip Entrance ✦
        </MagicalButton>
      </div>
    </div>
  );
}
