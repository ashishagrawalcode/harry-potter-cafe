"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";

gsap.registerPlugin(ScrollTrigger);

const TAU = Math.PI * 2;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Castle skyline (deterministic, so server and client match) ---------- */

const SKY_W = 1200;
const SKY_H = 200;

interface Tower {
  x: number;
  w: number;
  h: number;
  spire: number;
  windows: Array<{ x: number; y: number; delay: number; dur: number }>;
}

const TOWERS: Tower[] = (() => {
  const rand = mulberry32(90210);
  const out: Tower[] = [];
  let x = -10;
  while (x < SKY_W) {
    const w = 26 + rand() * 44;
    const h = 40 + rand() * 90;
    const spire = rand() > 0.5 ? 28 + rand() * 54 : 0;
    const windows: Tower["windows"] = [];
    const count = Math.floor(rand() * 3) + (h > 90 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      windows.push({
        x: x + w * (0.3 + rand() * 0.4),
        y: SKY_H - h + 12 + rand() * Math.max(12, h - 34),
        delay: rand() * 5,
        dur: 2.5 + rand() * 3.5,
      });
    }
    out.push({ x, w, h, spire, windows });
    x += w - 4 + rand() * 6;
  }
  return out;
})();

function Skyline() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative -mb-px h-24 w-full md:h-36"
      style={{
        background:
          "radial-gradient(60% 100% at 72% 100%, rgba(242,187,104,0.16), transparent 70%), radial-gradient(45% 90% at 18% 100%, rgba(35,75,54,0.4), transparent 70%)",
      }}
    >
      <svg
        viewBox={`0 0 ${SKY_W} ${SKY_H}`}
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        {TOWERS.map((t, i) => (
          <g key={i}>
            <path
              d={`M${t.x} ${SKY_H} V${SKY_H - t.h} H${t.x + t.w} V${SKY_H} Z`}
              fill="#080c0a"
              stroke="rgba(196,162,100,0.22)"
              strokeWidth="1"
            />
            {t.spire > 0 && (
              <polygon
                points={`${t.x - 3},${SKY_H - t.h} ${t.x + t.w / 2},${SKY_H - t.h - t.spire} ${t.x + t.w + 3},${SKY_H - t.h}`}
                fill="#080c0a"
                stroke="rgba(196,162,100,0.22)"
                strokeWidth="1"
              />
            )}
            {t.windows.map((w, j) => (
              <rect
                key={j}
                x={w.x}
                y={w.y}
                width="3.2"
                height="5.5"
                rx="1.4"
                fill="#f2bb68"
                className="animate-pulse motion-reduce:animate-none"
                style={{ animationDelay: `${w.delay}s`, animationDuration: `${w.dur}s` }}
              />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ---------- Wax seal ---------- */

const SEAL_PATH = (() => {
  const n = 30;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = 40 + (i % 2 === 0 ? 2.2 : -1.4) + Math.sin(i * 2.3) * 1.8;
    pts.push(`${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
})();

function WaxSeal() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="owl-seal-fill" cx="38%" cy="34%" r="75%">
          <stop offset="0%" stopColor="#9b3f52" />
          <stop offset="60%" stopColor="#702a38" />
          <stop offset="100%" stopColor="#4a1a24" />
        </radialGradient>
      </defs>
      <path d={SEAL_PATH} fill="url(#owl-seal-fill)" strokeLinejoin="round" stroke="#4a1a24" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(242,187,104,0.45)" strokeWidth="1.2" />
      <path
        d="M50 29 L54 46 L71 50 L54 54 L50 71 L46 54 L29 50 L46 46 Z"
        fill="rgba(242,187,104,0.85)"
      />
    </svg>
  );
}

/* ---------- Footer ---------- */

const DESTINATIONS = [
  { href: "/menu", label: "Book of Brews" },
  { href: "/potion-lab", label: "Potion Laboratory" },
  { href: "/houses", label: "Sorting Ceremony" },
  { href: "/reservations", label: "Great Hall Tables" },
  { href: "/dine-in", label: "Order at the Counter" },
  { href: "/profile", label: "Your Passport" },
];

export function OwlPostFooter() {
  const footerRef = useRef<HTMLElement>(null);
  const sealRef = useRef<HTMLSpanElement>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-owl-reveal]",
        { opacity: 0, y: 28, rotateX: 8 },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%" },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  // Stamp the wax seal when the letter is sent
  useEffect(() => {
    const seal = sealRef.current;
    if (!seal || !sentTo) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const tween = gsap.fromTo(
      seal,
      { scale: 2.4, rotate: -28, opacity: 0 },
      { scale: 1, rotate: -8, opacity: 1, duration: 0.55, ease: "back.out(1.6)" }
    );
    return () => {
      tween.kill();
    };
  }, [sentTo]);

  const sendLetter = (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (value) setSentTo(value);
  };

  return (
    <footer
      ref={footerRef}
      style={{ perspective: "900px" }}
      className="relative overflow-hidden border-t border-antique-gold/30 bg-gradient-to-b from-obsidian/95 via-midnight-forest/95 to-obsidian backdrop-blur-md"
    >
      <Skyline />

      <div className="px-6 pt-12 pb-10 md:px-14 lg:px-20">
        <div className="grid w-full gap-12 lg:grid-cols-12">
          {/* Letter */}
          <div data-owl-reveal="" className="space-y-5 lg:col-span-6">
            <EnchantedHeading
              text="The Forbidden Brew"
              as="h3"
              className="font-harry text-4xl tracking-wider text-antique-gold md:text-5xl"
            />
            <p className="max-w-md font-serif text-base leading-relaxed text-parchment/75">
              Send an owl to receive seasonal elixir announcements, secret room
              invitations and House Cup updates.
            </p>

            <div
              aria-live="polite"
              className="relative max-w-lg border border-antique-gold/30 bg-gradient-to-br from-parchment/[0.07] via-parchment/[0.02] to-transparent p-6"
            >
              <span aria-hidden="true" className="pointer-events-none absolute top-2 left-3 text-[10px] text-antique-gold/50">✦</span>
              <span aria-hidden="true" className="pointer-events-none absolute right-3 bottom-2 text-[10px] text-antique-gold/50">✦</span>

              {sentTo ? (
                <div className="flex items-center gap-5">
                  <span ref={sealRef} className="h-20 w-20 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]">
                    <WaxSeal />
                  </span>
                  <div className="space-y-2">
                    <p className="font-harry text-2xl text-candlelight">Your owl has left</p>
                    <p className="font-serif text-sm leading-relaxed break-all text-parchment/70">
                      Letters will arrive at {sentTo}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSentTo(null);
                        setEmail("");
                      }}
                      className="font-serif text-sm text-antique-gold underline decoration-antique-gold/40 underline-offset-4 transition-colors hover:text-candlelight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
                    >
                      Use a different address
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={sendLetter} className="space-y-4">
                  <label htmlFor="owl-post-email" className="block font-serif text-base text-parchment/85 italic">
                    Where should the owl land?
                  </label>
                  <div className="flex flex-wrap items-end gap-4">
                    <input
                      id="owl-post-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-w-0 flex-1 border-0 border-b border-antique-gold/45 bg-transparent px-0 py-2 font-serif text-base text-parchment placeholder:text-parchment/30 focus:border-candlelight focus:outline-none"
                    />
                    <MagicalButton type="submit" variant="primary">
                      Seal and send
                    </MagicalButton>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Destinations */}
          <nav
            data-owl-reveal=""
            aria-label="Footer destinations"
            className="space-y-4 lg:col-span-3"
          >
            <p className="font-harry text-2xl text-antique-gold">Destinations</p>
            <ul className="space-y-2.5 font-serif text-base text-parchment/75">
              {DESTINATIONS.map((d) => (
                <li key={d.href}>
                  <Link
                    href={d.href}
                    className="group inline-flex items-center gap-2.5 transition-colors hover:text-candlelight focus-visible:text-candlelight focus-visible:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="text-[9px] text-antique-gold/50 transition-transform duration-300 group-hover:rotate-90 group-hover:text-candlelight"
                    >
                      ✦
                    </span>
                    <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                      {d.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Hours */}
          <div data-owl-reveal="" className="space-y-4 lg:col-span-3">
            <p className="font-harry text-2xl text-antique-gold">Hours and Compass</p>
            <address className="space-y-2 font-serif text-base text-parchment/75 not-italic">
              <p>Diagon Alleyway, No. 9¾</p>
              <p>Daily, 10:00 AM to 11:30 PM</p>
            </address>
            <MagicalButton
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              variant="outline"
              className="mt-2"
            >
              Return to top
            </MagicalButton>
          </div>
        </div>

        <div
          data-owl-reveal=""
          className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-antique-gold/15 pt-6 font-serif text-sm text-parchment/50"
        >
          <p>The Forbidden Brew. Mischief managed.</p>
          <p aria-hidden="true" className="text-antique-gold/50">✦ ✦ ✦</p>
        </div>
      </div>
    </footer>
  );
}