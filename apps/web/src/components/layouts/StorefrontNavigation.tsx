"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStorefrontStore } from "@/stores/useStorefrontStore";
import { useCartStore } from "@/stores/useCartStore";

const NAV_LINKS = [
  { href: "/menu", label: "Book of Brews" },
  { href: "/potion-lab", label: "Potion Lab" },
  { href: "/houses", label: "Sorting" },
  { href: "/reservations", label: "Great Hall" },
  { href: "/dine-in", label: "Order" },
  { href: "/profile", label: "Passport" },
];

/** Octagonal "cut corner" outline used for the floating bar. */
const chamfer = (c: number) =>
  `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`;

/* ------------------------------------------------------------------ */
/* Spark particle system (canvas)                                      */
/* ------------------------------------------------------------------ */

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  tw: number;
  c: number;
};

const SPARK_COLORS = [
  "rgba(242,187,104,",
  "rgba(255,236,179,",
  "rgba(255,255,255,",
];
const MAX_SPARKS = 420;
const CANVAS_BLEED = 90; // sparks may fall this far below the bar

/* Embers drifting up inside the bar (deterministic -> no hydration drift) */
const EMBERS = [
  { left: "6%", delay: "0s", dur: "5.2s", size: 3 },
  { left: "15%", delay: "1.8s", dur: "6.4s", size: 2 },
  { left: "27%", delay: "0.6s", dur: "5.8s", size: 2 },
  { left: "38%", delay: "3.1s", dur: "6.9s", size: 3 },
  { left: "49%", delay: "1.2s", dur: "5.5s", size: 2 },
  { left: "61%", delay: "2.4s", dur: "6.2s", size: 3 },
  { left: "72%", delay: "0.2s", dur: "7s", size: 2 },
  { left: "83%", delay: "3.6s", dur: "5.9s", size: 2 },
  { left: "93%", delay: "1.5s", dur: "6.6s", size: 3 },
];

function Crest() {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="20" cy="20" r="14.5" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />
      <path
        d="M20 5 L22.6 17.4 L35 20 L22.6 22.6 L20 35 L17.4 22.6 L5 20 L17.4 17.4 Z"
        fill="currentColor"
      />
      <path
        d="M20 11 L21.2 18.8 L29 20 L21.2 21.2 L20 29 L18.8 21.2 L11 20 L18.8 18.8 Z"
        fill="#0b0f0d"
        opacity="0.55"
        transform="rotate(45 20 20)"
      />
    </svg>
  );
}

function CandleIcon({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
      <rect x="8.5" y="11" width="7" height="10" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 9.5v1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      {lit && (
        <path
          d="M12 2.5c2.1 2.5 3.1 4.1 3.1 5.6a3.1 3.1 0 0 1-6.2 0c0-1.5 1-3.1 3.1-5.6z"
          className="animate-pulse fill-candlelight motion-reduce:animate-none"
          style={{ animationDuration: "1.4s" }}
        />
      )}
    </svg>
  );
}

function TrunkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <rect x="3" y="8" width="18" height="12" rx="1.5" />
      <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18" />
      <rect x="10.5" y="11.5" width="3" height="3" />
    </svg>
  );
}

/** The Golden Snitch: flapping wings, golden body. */
function Snitch() {
  return (
    <svg viewBox="0 0 48 32" className="h-8 w-12 overflow-visible" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="fb-snitch-gold" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff3cf" />
          <stop offset="55%" stopColor="#f2bb68" />
          <stop offset="100%" stopColor="#a8741f" />
        </radialGradient>
      </defs>
      <g className="fb-wing fb-wing-l">
        <path
          d="M20 16 C14 8, 6 5, 1 8 C5 13, 12 16, 20 17 Z"
          fill="#fff3cf"
          fillOpacity="0.8"
          stroke="#f2bb68"
          strokeWidth="0.5"
        />
      </g>
      <g className="fb-wing fb-wing-r">
        <path
          d="M28 16 C34 8, 42 5, 47 8 C43 13, 36 16, 28 17 Z"
          fill="#fff3cf"
          fillOpacity="0.8"
          stroke="#f2bb68"
          strokeWidth="0.5"
        />
      </g>
      <circle cx="24" cy="16" r="5.2" fill="url(#fb-snitch-gold)" />
      <circle cx="24" cy="16" r="5.2" stroke="#fff3cf" strokeWidth="0.4" opacity="0.6" />
    </svg>
  );
}

/** Slow-spinning rune circle for the mobile menu backdrop. */
function RuneCircle() {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.6"
      aria-hidden="true"
      className="fb-spin pointer-events-none absolute -right-24 -bottom-24 h-[26rem] w-[26rem] text-antique-gold/20"
    >
      <circle cx="100" cy="100" r="96" />
      <circle cx="100" cy="100" r="88" strokeDasharray="2 4" />
      <circle cx="100" cy="100" r="62" />
      <polygon points="100,12 176,144 24,144" />
      <polygon points="100,188 24,56 176,56" />
      <circle cx="100" cy="100" r="6" fill="currentColor" />
    </svg>
  );
}

const ICON_BUTTON =
  "btn-enchanted inline-flex items-center gap-2 border border-antique-gold/40 bg-obsidian/70 px-3.5 py-2 font-serif text-sm tracking-wide text-parchment focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold";

/** Keyframes + small helper classes. Kept here so this file is self-contained. */
const MAGIC_CSS = `
@keyframes fb-sheen { from { background-position: 0% 50%; } to { background-position: 200% 50%; } }
@keyframes fb-shimmer {
  0% { background-position: 100% 0; }
  55%, 100% { background-position: 0% 0; }
}
@keyframes fb-glow {
  0%, 100% { filter: drop-shadow(0 0 6px rgba(242,187,104,.30)); }
  50% { filter: drop-shadow(0 0 15px rgba(242,187,104,.70)); }
}
@keyframes fb-ember {
  0% { transform: translate(0, 4px) scale(.6); opacity: 0; }
  20% { opacity: .9; }
  100% { transform: translate(8px, -42px) scale(1); opacity: 0; }
}
@keyframes fb-spin { to { transform: rotate(360deg); } }
@keyframes fb-flap-l { 0%, 100% { transform: rotate(-26deg); } 50% { transform: rotate(14deg); } }
@keyframes fb-flap-r { 0%, 100% { transform: rotate(26deg); } 50% { transform: rotate(-14deg); } }

.fb-border {
  background: linear-gradient(90deg, rgba(242,187,104,.22), rgba(255,236,179,.95), rgba(242,187,104,.22), rgba(255,236,179,.95), rgba(242,187,104,.22));
  background-size: 200% 100%;
  animation: fb-sheen 7s linear infinite;
}
.fb-shimmer {
  background-image: linear-gradient(100deg, #c79a4a 0%, #c79a4a 36%, #fff3cf 47%, #f2bb68 53%, #c79a4a 64%, #c79a4a 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: fb-shimmer 6s ease-in-out infinite;
}
.fb-glow { animation: fb-glow 3.6s ease-in-out infinite; }
.fb-crest { transform: perspective(300px) rotateY(0deg); transition: transform 1.1s cubic-bezier(.22,1,.36,1); }
.group:hover .fb-crest { transform: perspective(300px) rotateY(360deg); }

.fb-link {
  transform: perspective(500px) translateZ(0) rotateX(0deg);
  transition: transform .45s cubic-bezier(.22,1,.36,1), color .3s, text-shadow .3s;
}
.fb-link:hover, .fb-link:focus-visible {
  transform: perspective(500px) translateZ(22px) rotateX(-10deg);
  text-shadow: 0 0 14px rgba(242,187,104,.75), 0 6px 14px rgba(0,0,0,.6);
}

.fb-ember {
  position: absolute; bottom: 4px; border-radius: 9999px;
  background: #f2bb68; box-shadow: 0 0 8px 2px rgba(242,187,104,.7);
  opacity: 0; animation: fb-ember 6s ease-out infinite;
}
.fb-shell[data-lit="false"] .fb-ember { display: none; }

.fb-spin { animation: fb-spin 60s linear infinite; }
.fb-wing { transform-box: fill-box; }
.fb-wing-l { transform-origin: 100% 50%; animation: fb-flap-l .16s ease-in-out infinite; }
.fb-wing-r { transform-origin: 0% 50%; animation: fb-flap-r .16s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .fb-border, .fb-shimmer, .fb-glow, .fb-ember, .fb-spin, .fb-wing { animation: none; }
  .fb-crest, .fb-link { transition: none; }
  .group:hover .fb-crest { transform: none; }
  .fb-link:hover, .fb-link:focus-visible { transform: none; }
}
`;

export function StorefrontNavigation() {
  const pathname = usePathname();
  const isAudioMuted = useStorefrontStore((s) => s.isAudioMuted);
  const toggleAudio = useStorefrontStore((s) => s.toggleAudio);
  const cartCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.quantity, 0)
  );
  const lit = !isAudioMuted;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [hoverHref, setHoverHref] = useState<string | null>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number } | null>(null);

  const listRef = useRef<HTMLUListElement>(null);
  const threadRef = useRef<HTMLSpanElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const cartLinkRef = useRef<HTMLAnchorElement>(null);
  const prevCount = useRef(cartCount);

  // Magic refs
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const snitchRef = useRef<HTMLDivElement>(null);
  const sparks = useRef<Spark[]>([]);
  const pointer = useRef({ x: 0, y: 0, inside: false, lastEmit: 0 });
  const tilt = useRef({ tx: 0, ty: 0, cx: 0, cy: 0 });
  const reducedRef = useRef(false);
  const litRef = useRef(lit);

  useEffect(() => {
    litRef.current = lit;
  }, [lit]);

  /** Emit `n` sparks at (x, y) in shell-local coordinates. */
  const burst = useCallback(
    (x: number, y: number, n = 14, power = 1, spread = 0) => {
      if (reducedRef.current) return;
      const arr = sparks.current;
      for (let i = 0; i < n && arr.length < MAX_SPARKS; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (0.5 + Math.random() * 2.2) * power;
        arr.push({
          x: x + (Math.random() - 0.5) * spread,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.7 * power,
          life: 0,
          max: 45 + Math.random() * 45,
          size: 0.8 + Math.random() * 1.7,
          tw: Math.random() * 6,
          c: Math.floor(Math.random() * SPARK_COLORS.length),
        });
      }
    },
    []
  );

  /** Burst from the bottom edge of an element (hover underline, buttons...). */
  const sparkAt = useCallback(
    (el: HTMLElement | null, n: number, power = 1, spreadRatio = 0.7) => {
      const shell = shellRef.current;
      if (!el || !shell) return;
      const a = el.getBoundingClientRect();
      const b = shell.getBoundingClientRect();
      burst(
        a.left - b.left + a.width / 2,
        a.top - b.top + a.height * 0.85,
        n,
        power,
        a.width * spreadRatio
      );
    },
    [burst]
  );

  // Scroll state: compact bar, hide on scroll down / show on scroll up, progress thread.
  useEffect(() => {
    let raf = 0;
    let lastY = window.scrollY;

    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 40);

      const delta = y - lastY;
      if (Math.abs(delta) > 6) {
        setHidden(delta > 0 && y > 280);
        lastY = y;
      }

      const max = document.documentElement.scrollHeight - window.innerHeight;
      threadRef.current?.style.setProperty(
        "--p",
        String(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0)
      );
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // The spell engine: tilt easing, snitch flight, spark physics + drawing.
  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    const snitch = snitchRef.current;
    if (!shell || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedRef.current = reduced.matches;
    const onReducedChange = () => {
      reducedRef.current = reduced.matches;
      if (reduced.matches) {
        sparks.current.length = 0;
        shell.style.transform = "";
        if (snitch) snitch.style.opacity = "0";
      }
    };
    reduced.addEventListener("change", onReducedChange);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let shellH = 0;

    const resize = () => {
      w = shell.offsetWidth;
      shellH = shell.offsetHeight;
      h = shellH + CANVAS_BLEED;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(shell);

    const snitchPos = { x: w * 0.5, y: shellH * 0.5, ready: false };
    let lastTransform = "";
    let dirty = false;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(2.5, (now - last) / 16.667);
      last = now;
      if (document.hidden || reducedRef.current) return;

      // 1) Ease the 3D tilt
      const t = tilt.current;
      t.cx += (t.tx - t.cx) * 0.09 * dt;
      t.cy += (t.ty - t.cy) * 0.09 * dt;
      const tr =
        Math.abs(t.cx) < 0.01 && Math.abs(t.cy) < 0.01 && t.tx === 0 && t.ty === 0
          ? ""
          : `perspective(1400px) rotateX(${t.cy.toFixed(2)}deg) rotateY(${t.cx.toFixed(2)}deg)`;
      if (tr !== lastTransform) {
        shell.style.transform = tr;
        lastTransform = tr;
      }

      // 2) The snitch: idles in a loose figure-eight, chases the wand on hover
      if (snitch) {
        const desktop = window.innerWidth >= 1024;
        if (desktop && litRef.current) {
          const p = pointer.current;
          const time = now / 1000;
          let tx: number;
          let ty: number;
          if (p.inside) {
            tx = p.x + 38;
            ty = p.y - 20 + Math.sin(time * 6) * 5;
          } else {
            tx = w * 0.5 + Math.sin(time * 0.45) * w * 0.42;
            ty = shellH * 0.5 + Math.sin(time * 1.7) * shellH * 0.38;
          }
          if (!snitchPos.ready) {
            snitchPos.x = tx;
            snitchPos.y = ty;
            snitchPos.ready = true;
          }
          const dx = tx - snitchPos.x;
          snitchPos.x += dx * 0.06 * dt;
          snitchPos.y += (ty - snitchPos.y) * 0.06 * dt;
          const angle = Math.max(-28, Math.min(28, dx * 0.18));
          snitch.style.transform = `translate3d(${snitchPos.x.toFixed(1)}px, ${snitchPos.y.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg)`;
          snitch.style.opacity = "1";
          if (Math.random() < 0.4 * dt && sparks.current.length < MAX_SPARKS) {
            burst(snitchPos.x, snitchPos.y, 1, 0.25);
          }
        } else {
          snitch.style.opacity = "0";
        }
      }

      // 3) Spark physics + drawing
      const arr = sparks.current;
      if (arr.length === 0 && !dirty) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = arr.length - 1; i >= 0; i--) {
        const s = arr[i];
        s.life += dt;
        if (s.life >= s.max) {
          arr.splice(i, 1);
          continue;
        }
        s.vy += 0.035 * dt;
        s.vx *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - s.life / s.max;
        const a = k * (0.6 + 0.4 * Math.sin(s.life * 0.6 + s.tw));
        const col = SPARK_COLORS[s.c];
        ctx.fillStyle = `${col}${(a * 0.18).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 3.2 * (0.5 + k), 0, 6.2832);
        ctx.fill();
        ctx.fillStyle = `${col}${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.5 + k * 0.7), 0, 6.2832);
        ctx.fill();
      }
      dirty = arr.length > 0;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      reduced.removeEventListener("change", onReducedChange);
    };
  }, [burst]);

  // Pointer interaction on the whole header: tilt target, spotlight, wand trail
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const shell = shellRef.current;
    if (!shell || reducedRef.current) return;
    const r = shell.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const p = pointer.current;
    p.x = x;
    p.y = y;
    p.inside = true;

    shell.style.setProperty("--mx", `${x}px`);
    shell.style.setProperty("--my", `${y}px`);

    if (e.pointerType === "mouse") {
      const strength = scrolled ? 1 : 0.25; // full-width bar leans less
      tilt.current.tx = (x / r.width - 0.5) * 5 * strength;
      tilt.current.ty = -(y / r.height - 0.5) * 7 * strength;

      const now = performance.now();
      if (litRef.current && now - p.lastEmit > 22) {
        p.lastEmit = now;
        burst(x, y, 1, 0.45);
      }
    }
  };

  const handlePointerLeave = () => {
    pointer.current.inside = false;
    tilt.current.tx = 0;
    tilt.current.ty = 0;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const shell = shellRef.current;
    if (!shell) return;
    const r = shell.getBoundingClientRect();
    burst(e.clientX - r.left, e.clientY - r.top, 18, 1.1);
  };

  // Sliding ember indicator: follows hover/focus, rests on the active page
  const targetHref =
    hoverHref ?? (NAV_LINKS.some((l) => l.href === pathname) ? pathname : null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      if (!targetHref) {
        setIndicator(null);
        return;
      }
      const el = list.querySelector<HTMLElement>(`[data-href="${targetHref}"]`);
      if (!el) {
        setIndicator(null);
        return;
      }
      setIndicator({ x: el.offsetLeft, w: el.offsetWidth });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [targetHref, scrolled]);

  // Bump the trunk badge (and shower it with sparks) when something is added
  useEffect(() => {
    const badge = badgeRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && cartCount > prevCount.current) {
      sparkAt(cartLinkRef.current, 28, 1.4, 0.9);
      badge?.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.55)" },
          { transform: "scale(1)" },
        ],
        { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
    prevCount.current = cartCount;
  }, [cartCount, sparkAt]);

  // Mobile menu: lock page scroll, close on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const isHidden = hidden && !mobileOpen && !focusWithin;

  return (
    <>
      <style>{MAGIC_CSS}</style>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-antique-gold focus:px-4 focus:py-2 focus:font-serif focus:text-obsidian"
      >
        Skip to content
      </a>

      <header
        onFocus={() => setFocusWithin(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocusWithin(false);
          }
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        className={`fixed inset-x-0 top-0 z-40 transition-[transform,padding] duration-500 ease-out ${scrolled ? "px-3 pt-3 drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)] md:px-10" : "px-0 pt-0"
          } ${isHidden ? "-translate-y-[130%]" : "translate-y-0"}`}
      >
        {/* Shell: receives the 3D tilt. Sparks + snitch live here so they can escape the bar. */}
        <div
          ref={shellRef}
          data-lit={lit}
          className="fb-shell relative"
          style={{ transformOrigin: "50% 0%" }}
        >
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20"
          />

          <div
            ref={snitchRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20 -mt-4 -ml-6 hidden opacity-0 transition-opacity duration-500 lg:block"
          >
            <Snitch />
          </div>

          {/* Animated gold edge (sits behind the nav so the nav's backdrop-blur still works) */}
          <span
            aria-hidden="true"
            style={{ clipPath: chamfer(16) }}
            className={`fb-border pointer-events-none absolute inset-0 transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"
              }`}
          />

          <nav
            aria-label="Storefront navigation"
            style={scrolled ? { clipPath: chamfer(15), margin: 1 } : undefined}
            className={`relative flex items-center justify-between gap-6 px-5 transition-[padding,background-color] duration-500 md:px-10 ${scrolled
              ? "bg-obsidian/90 py-2.5 backdrop-blur-xl"
              : "border-b border-antique-gold/15 bg-gradient-to-b from-obsidian/85 to-transparent py-4 backdrop-blur-sm"
              }`}
          >
            {/* Lumos: candlelight that follows your wand */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-700 motion-reduce:hidden"
              style={{
                opacity: lit ? 1 : 0,
                background:
                  "radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(242,187,104,0.16), transparent 70%)",
              }}
            />
            {/* Nox: lights out */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/40 transition-opacity duration-700"
              style={{ opacity: lit ? 0 : 1 }}
            />

            {/* Embers drifting up inside the bar */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {EMBERS.map((e, i) => (
                <span
                  key={i}
                  className="fb-ember"
                  style={{
                    left: e.left,
                    width: e.size,
                    height: e.size,
                    animationDelay: e.delay,
                    animationDuration: e.dur,
                  }}
                />
              ))}
            </span>

            <Link
              href="/"
              className="group relative flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-antique-gold"
              onClick={() => setMobileOpen(false)}
              onMouseEnter={(e) => sparkAt(e.currentTarget, 12, 0.9, 0.4)}
            >
              <span className="fb-glow h-9 w-9 text-antique-gold">
                <span className="fb-crest block h-full w-full">
                  <Crest />
                </span>
              </span>
              <span className="fb-shimmer font-harry text-2xl tracking-wider sm:text-3xl">
                The Forbidden Brew
              </span>
            </Link>

            <ul
              ref={listRef}
              onMouseLeave={() => setHoverHref(null)}
              className="relative hidden items-center lg:flex"
            >
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      data-href={item.href}
                      aria-current={active ? "page" : undefined}
                      onMouseEnter={(e) => {
                        setHoverHref(item.href);
                        sparkAt(e.currentTarget, 9, 0.8);
                      }}
                      onFocus={() => setHoverHref(item.href)}
                      onBlur={() => setHoverHref(null)}
                      className={`fb-link block px-3.5 py-2 font-serif text-[0.95rem] tracking-wide focus-visible:outline-none ${active
                        ? "text-candlelight"
                        : "text-parchment/75 hover:text-candlelight focus-visible:text-candlelight"
                        }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-candlelight to-transparent transition-[transform,width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translateX(${indicator?.x ?? 0}px)`,
                  width: indicator?.w ?? 0,
                  opacity: indicator ? 1 : 0,
                }}
              >
                <span className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-candlelight shadow-[0_0_10px_3px_rgba(242,187,104,0.7)]" />
              </span>
            </ul>

            <div className="relative flex items-center gap-2">
              <Link
                ref={cartLinkRef}
                href="/cart"
                aria-label={`Trunk, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                className={ICON_BUTTON}
              >
                <TrunkIcon />
                <span className="btn-label hidden sm:inline">Trunk</span>
                {cartCount > 0 && (
                  <span
                    ref={badgeRef}
                    className="min-w-5 rounded-full bg-antique-gold px-1.5 text-center text-[11px] leading-5 font-semibold text-obsidian"
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={(e) => {
                  // Lumos = big golden flare, Nox = a small puff
                  sparkAt(e.currentTarget, isAudioMuted ? 34 : 8, isAudioMuted ? 1.5 : 0.6, 0.6);
                  toggleAudio();
                }}
                aria-pressed={!isAudioMuted}
                aria-label={isAudioMuted ? "Unmute ambient audio" : "Mute ambient audio"}
                className={`${ICON_BUTTON} hidden sm:inline-flex ${isAudioMuted ? "text-parchment/70" : "text-candlelight"
                  }`}
              >
                <CandleIcon lit={!isAudioMuted} />
                <span className="btn-label">{isAudioMuted ? "Nox" : "Lumos"}</span>
              </button>

              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                className="btn-enchanted relative h-10 w-10 border border-antique-gold/40 text-parchment focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold lg:hidden"
              >
                <span
                  className={`absolute top-1/2 left-1/2 h-px w-5 -translate-x-1/2 bg-current transition-transform duration-300 ${mobileOpen ? "translate-y-0 rotate-45" : "-translate-y-1.5"
                    }`}
                />
                <span
                  className={`absolute top-1/2 left-1/2 h-px w-5 -translate-x-1/2 bg-current transition-opacity duration-200 ${mobileOpen ? "opacity-0" : "opacity-100"
                    }`}
                />
                <span
                  className={`absolute top-1/2 left-1/2 h-px w-5 -translate-x-1/2 bg-current transition-transform duration-300 ${mobileOpen ? "translate-y-0 -rotate-45" : "translate-y-1.5"
                    }`}
                />
              </button>
            </div>

            {/* Reading thread: a gold line that fills as you move through the hall */}
            <span
              ref={threadRef}
              aria-hidden="true"
              className={`pointer-events-none absolute right-3 bottom-0 left-3 h-px bg-antique-gold/10 transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"
                }`}
            >
              <span
                className="absolute inset-y-0 left-0 w-full origin-left bg-gradient-to-r from-antique-gold/20 to-candlelight"
                style={{ transform: "scaleX(var(--p, 0))" }}
              />
              <span
                className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-candlelight shadow-[0_0_8px_2px_rgba(242,187,104,0.8)]"
                style={{ left: "calc(var(--p, 0) * 100%)" }}
              />
            </span>
          </nav>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        data-lenis-prevent=""
        className={`fixed inset-0 z-30 flex flex-col justify-center overflow-hidden overflow-y-auto bg-obsidian/95 px-8 pt-28 pb-10 backdrop-blur-xl transition-[opacity,visibility] duration-500 motion-reduce:transition-none lg:hidden ${mobileOpen ? "visible opacity-100" : "invisible opacity-0"
          }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_100%,rgba(242,187,104,0.14),transparent_60%),radial-gradient(ellipse_at_10%_0%,rgba(35,75,54,0.4),transparent_55%)]"
        />
        <RuneCircle />

        {/* perspective on the list makes each item unfold like hanging parchment */}
        <ul className="relative flex flex-col gap-1" style={{ perspective: "900px" }}>
          {NAV_LINKS.map((item, idx) => {
            const active = pathname === item.href;
            return (
              <li
                key={item.href}
                className={`origin-top transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${mobileOpen
                  ? "opacity-100 [transform:rotateX(0deg)_translateY(0)]"
                  : "opacity-0 [transform:rotateX(-80deg)_translateY(24px)]"
                  }`}
                style={{ transitionDelay: mobileOpen ? `${140 + idx * 70}ms` : "0ms" }}
              >
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-baseline gap-4 border-b border-antique-gold/10 py-3.5 font-harry text-4xl tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold ${active ? "text-candlelight" : "text-parchment/85 hover:text-candlelight"
                    }`}
                >
                  <span aria-hidden="true" className="text-sm text-antique-gold/60">
                    ✦
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div
          className={`relative mt-8 flex items-center justify-between gap-4 font-serif text-sm text-parchment/60 transition-opacity duration-700 ${mobileOpen ? "opacity-100" : "opacity-0"
            }`}
          style={{ transitionDelay: mobileOpen ? "700ms" : "0ms" }}
        >
          <span>Open daily, 10:00 AM to 11:30 PM</span>
          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={!isAudioMuted}
            className={`${ICON_BUTTON} sm:hidden ${isAudioMuted ? "text-parchment/70" : "text-candlelight"}`}
          >
            <CandleIcon lit={!isAudioMuted} />
            <span className="btn-label">{isAudioMuted ? "Nox" : "Lumos"}</span>
          </button>
        </div>
      </div>
    </>
  );
}