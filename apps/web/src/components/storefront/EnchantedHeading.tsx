"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface EnchantedHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3";
  trigger?: "mount" | "scroll";
  className?: string;
}

/**
 * Signature flying-letter typography:
 * - Assembles characters IN from scattered 3D positions and disperses OUT on scroll leave.
 * - Uses GPU-only transforms (`x`, `y`, `z`, `rotateX/Y/Z`, `scale`, `opacity`).
 * - Preserves full accessible text via `aria-label` and respects `prefers-reduced-motion`.
 */
export function EnchantedHeading({
  text,
  as: Tag = "h2",
  trigger = "scroll",
  className = "",
}: EnchantedHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = headingRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      return;
    }

    const chars = el.querySelectorAll<HTMLElement>("[data-char]");
    const ctx = gsap.context(() => {
      const fromVars = {
        opacity: 0,
        x: (i: number) => Math.sin(i * 2.1) * 120,
        y: (i: number) => Math.cos(i * 1.7) * 75,
        z: (i: number) => -110 + (i % 4) * 50,
        rotateX: (i: number) => (i % 2 === 0 ? 1 : -1) * 35,
        rotateY: (i: number) => (i % 3 === 0 ? 1 : -1) * 45,
        rotateZ: (i: number) => Math.sin(i) * 16,
        scale: 0.72,
      };

      const toVars: gsap.TweenVars = {
        opacity: 1,
        x: 0,
        y: 0,
        z: 0,
        rotateX: 0,
        rotateY: 0,
        rotateZ: 0,
        scale: 1,
        duration: 1.1,
        stagger: 0.03,
        ease: "power3.out",
      };

      if (trigger === "mount") {
        gsap.fromTo(chars, fromVars, { ...toVars, delay: 0.15 });
      } else {
        gsap.fromTo(chars, fromVars, {
          ...toVars,
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            end: "bottom 15%",
            toggleActions: "play reverse play reverse",
          },
        });
      }
    }, el);

    return () => ctx.revert();
  }, [text, trigger]);

  const words = text.split(" ");

  return (
    <Tag
      ref={headingRef}
      aria-label={text}
      style={{ perspective: "900px" }}
      className={className}
    >
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block whitespace-nowrap">
          {word.split("").map((char, cIdx) => (
            <span
              key={`${char}-${cIdx}`}
              data-char=""
              aria-hidden="true"
              className="inline-block will-change-transform"
            >
              {char}
            </span>
          ))}
          {wIdx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </Tag>
  );
}
