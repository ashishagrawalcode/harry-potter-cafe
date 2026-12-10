"use client";

import { useRef, useState } from "react";

interface SpatialCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Dimensional CSS 3D artifact card with pointer-responsive tilt,
 * engraved corner rune accents, and subtle candlelight glow.
 */
export function SpatialCard({ children, className = "" }: SpatialCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState(
    "perspective(900px) rotateX(0deg) rotateY(0deg)"
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTransform(
      `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(
        px * 7
      ).toFixed(2)}deg)`
    );
  };

  const handleMouseLeave = () => {
    setTransform("perspective(900px) rotateX(0deg) rotateY(0deg)");
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transform, transformStyle: "preserve-3d" }}
      className={`card-enchanted transition-transform duration-300 ease-out ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-3 right-3 text-[10px] text-antique-gold/55"
      >
        ✦
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 text-[10px] text-antique-gold/55"
      >
        ✦
      </span>
      {children}
    </div>
  );
}
