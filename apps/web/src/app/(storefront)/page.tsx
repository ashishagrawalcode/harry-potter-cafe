"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CinematicPlayer } from "@/components/storefront/CinematicPlayer";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { SpatialCard } from "@/components/ui/SpatialCard";

gsap.registerPlugin(ScrollTrigger);

const GATEWAY_KEY = "tfb_gateway_seen";
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const prefersReduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* Hooks & tiny primitives                                             */
/* ------------------------------------------------------------------ */

function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced()) {
      const id = requestAnimationFrame(() => setInView(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, inView] as const;
}

/** Fades + lifts its children into place the first time they scroll into view. */
function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const [ref, inView] = useInView<HTMLDivElement>(0.12);
  return (
    <div
      ref={ref}
      className={`transition-[opacity,translate] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${inView
          ? "translate-y-0 opacity-100"
          : "translate-y-8 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100"
        } ${className}`}
      style={{ transitionDelay: inView ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  );
}

function CountUp({ to, active }: { to: number; active: boolean }) {
  const [v, setV] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (prefersReduced()) {
      const id = requestAnimationFrame(() => setV(to));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1700;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, to]);

  return <>{v}</>;
}

function Numeral({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-10 right-0 font-harry text-[8rem] leading-none text-antique-gold/[0.07] select-none"
    >
      {children}
    </span>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((i) => (
        <li
          key={i}
          className="rounded-full border border-antique-gold/25 px-3 py-1 text-[11px] tracking-[0.16em] text-antique-gold/90 uppercase"
        >
          {i}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Magic ribbon: marquee that speeds up + skews with scroll velocity   */
/* ------------------------------------------------------------------ */

const RIBBON_WORDS = [
  "Butterbeer",
  "Potion Lab",
  "The Sorting",
  "Great Hall",
  "Elixirs & Feast",
  "House Cup",
];

function MagicRibbon() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || prefersReduced()) return;

    let x = 0;
    let v = 0;
    let lastY = window.scrollY;
    let visible = true;
    let raf = 0;

    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
    });
    io.observe(track);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const y = window.scrollY;
      v += (y - lastY - v) * 0.1;
      lastY = y;
      if (!visible || document.hidden) return;

      const half = track.scrollWidth / 2;
      x -= 0.7 + Math.min(Math.abs(v), 50) * 0.14;
      if (x <= -half) x += half;
      const skew = Math.max(-9, Math.min(9, v * 0.22));
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const sequence = [...RIBBON_WORDS, ...RIBBON_WORDS];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative -rotate-1 overflow-hidden border-y border-antique-gold/25 bg-obsidian/70 py-4 backdrop-blur-sm [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div ref={trackRef} className="flex w-max items-center gap-8 whitespace-nowrap will-change-transform">
        {[0, 1].map((copy) =>
          sequence.map((word, i) => (
            <span key={`${copy}-${i}`} className="flex items-center gap-8">
              <span
                className={`font-harry text-4xl tracking-wider sm:text-5xl ${i % 2 === 0
                    ? "text-antique-gold/85"
                    : "text-transparent [-webkit-text-stroke:1px_rgba(242,187,104,0.55)]"
                  }`}
              >
                {word}
              </span>
              <span className="text-antique-gold/50">✦</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter rail                                                        */
/* ------------------------------------------------------------------ */

const CHAPTERS = [
  { id: "hall", label: "The Hall" },
  { id: "elixir", label: "Signature Elixir" },
  { id: "feast", label: "The Feast" },
  { id: "alchemy", label: "Potions & Sorting" },
  { id: "cup", label: "House Cup" },
  { id: "seat", label: "Your Seat" },
];

function ChapterRail({ hidden }: { hidden: boolean }) {
  const [active, setActive] = useState("hall");

  useEffect(() => {
    if (hidden) return;
    const els = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [hidden]);

  if (hidden) return null;

  return (
    <nav
      aria-label="Chapters"
      className="pointer-events-auto fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 xl:block"
    >
      <ul className="relative flex flex-col items-end gap-5">
        <span
          aria-hidden="true"
          className="absolute top-1 right-[3px] bottom-1 w-px bg-gradient-to-b from-transparent via-antique-gold/30 to-transparent"
        />
        {CHAPTERS.map((c) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={on ? "true" : undefined}
                className="group flex items-center gap-3 focus-visible:outline-none"
              >
                <span
                  className={`font-serif text-[11px] tracking-[0.2em] uppercase transition-[opacity,translate,color] duration-300 ${on
                      ? "translate-x-0 text-candlelight opacity-100"
                      : "translate-x-2 text-parchment/70 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                    }`}
                >
                  {c.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`relative h-[7px] w-[7px] rotate-45 border transition-all duration-300 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-antique-gold ${on
                      ? "scale-125 border-candlelight bg-candlelight shadow-[0_0_10px_2px_rgba(242,187,104,0.8)]"
                      : "border-antique-gold/60 bg-obsidian group-hover:border-candlelight"
                    }`}
                />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter III: flavour meters                                         */
/* ------------------------------------------------------------------ */

const FLAVOUR = [
  { label: "Sweetness", v: 4 },
  { label: "Warmth", v: 5 },
  { label: "Spice", v: 2 },
  { label: "Foam", v: 4 },
];

function FlavourMeters() {
  const [ref, inView] = useInView<HTMLDListElement>(0.35);
  return (
    <dl ref={ref} className="space-y-3">
      {FLAVOUR.map((f, i) => (
        <div key={f.label} className="grid grid-cols-[5.5rem_1fr] items-center gap-4">
          <dt className="text-[11px] tracking-[0.2em] text-parchment/70 uppercase">
            {f.label}
          </dt>
          <dd className="h-1 bg-antique-gold/15">
            <span className="sr-only">{f.v} out of 5</span>
            <span
              aria-hidden="true"
              className="block h-full origin-left bg-gradient-to-r from-antique-gold to-candlelight shadow-[0_0_10px_rgba(242,187,104,0.6)] transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                width: `${f.v * 20}%`,
                transform: inView ? "scaleX(1)" : "scaleX(0)",
                transitionDelay: `${i * 120}ms`,
              }}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------ */
/* House Cup interlude                                                 */
/* ------------------------------------------------------------------ */

// TODO: replace with live loyalty-point totals once the House Cup backend exists.
const HOUSE_CUP = [
  { name: "Slytherin", pts: 1317, color: "#2f9a5c" },
  { name: "Gryffindor", pts: 1240, color: "#c8372d" },
  { name: "Hufflepuff", pts: 1185, color: "#e0a526" },
  { name: "Ravenclaw", pts: 1102, color: "#4f7bd8" },
];

function HouseCup() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const max = Math.max(...HOUSE_CUP.map((h) => h.pts));

  return (
    <section id="cup" className="scroll-mt-24 w-full px-6 py-20 md:px-14 lg:px-20">
      <div className="pointer-events-auto grid items-center gap-12 border border-antique-gold/20 bg-obsidian/55 p-8 backdrop-blur-sm lg:grid-cols-[1fr_1.2fr] lg:p-12">
        <Reveal className="space-y-5">
          <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
            Interlude · The House Cup
          </p>
          <EnchantedHeading
            text="Four Houses. One Cup."
            className="font-harry text-4xl text-parchment sm:text-5xl"
          />
          <p className="font-serif text-lg leading-relaxed text-parchment/75">
            Every order earns points for your house. Get sorted, sip loyally, and
            watch your colours climb the standings.
          </p>
          <MagicalButton href="/houses" variant="primary">
            Join a House
          </MagicalButton>
        </Reveal>

        <div ref={ref} className="space-y-5" role="list" aria-label="House Cup standings">
          <p className="text-[11px] tracking-[0.24em] text-parchment/50 uppercase">
            Standings this week
          </p>
          {HOUSE_CUP.map((h, i) => (
            <div key={h.name} role="listitem" className="space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <span className="flex items-center gap-3 font-serif text-lg text-parchment">
                  <span className="text-xs text-antique-gold/60 tabular-nums">{i + 1}</span>
                  {h.name}
                  {i === 0 && (
                    <span className="rounded-full bg-antique-gold px-2 py-0.5 text-[9px] font-semibold tracking-[0.18em] text-obsidian uppercase">
                      Leading
                    </span>
                  )}
                </span>
                <span className="font-sans text-sm text-antique-gold tabular-nums">
                  <CountUp to={h.pts} active={inView} /> pts
                </span>
              </div>
              <div className="h-2 bg-antique-gold/10">
                <div
                  className="h-full origin-left transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  style={{
                    width: `${(h.pts / max) * 100}%`,
                    background: `linear-gradient(90deg, ${h.color}99, ${h.color})`,
                    boxShadow: `0 0 14px ${h.color}88`,
                    transform: inView ? "scaleX(1)" : "scaleX(0)",
                    transitionDelay: `${i * 140}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Stats band                                                          */
/* ------------------------------------------------------------------ */

// Keep the first number in sync with the menu data.
const STATS = [
  { n: 13, label: "Brews & bites in the Book" },
  { n: 4, label: "Houses await your sorting" },
  { n: 365, label: "Nights of candlelight a year" },
];

function StatsBand() {
  const [ref, inView] = useInView<HTMLElement>(0.35);
  return (
    <section
      ref={ref}
      aria-label="The Forbidden Brew at a glance"
      className="w-full px-6 py-12 md:px-14 lg:px-20"
    >
      <dl className="pointer-events-auto grid gap-px border border-antique-gold/20 bg-antique-gold/15 sm:grid-cols-3">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="flex flex-col-reverse gap-2 bg-obsidian/85 p-8 text-center backdrop-blur-sm"
          >
            <dt className="text-[11px] tracking-[0.24em] text-parchment/65 uppercase">
              {s.label}
            </dt>
            <dd className="font-harry text-6xl text-candlelight tabular-nums">
              <CountUp to={s.n} active={inView} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function StorefrontHomePage() {
  // Resolved before first paint (no hydration mismatch, no flash of the hero).
  const [showGateway, setShowGateway] = useState(false);
  const [ready, setReady] = useState(false);

  const heroSectionRef = useRef<HTMLElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useIsoLayoutEffect(() => {
    let seen = false;
    try {
      seen = Boolean(sessionStorage.getItem(GATEWAY_KEY));
    } catch {
      seen = false;
    }
    setShowGateway(!seen);
    setReady(true);
  }, []);

  const completeGateway = () => {
    try {
      sessionStorage.setItem(GATEWAY_KEY, "1");
    } catch {
      /* private mode: fine */
    }
    setShowGateway(false);
  };

  const heroLive = ready && !showGateway;

  // Hero video: play only while visible, tab active and gateway closed
  useEffect(() => {
    const video = heroVideoRef.current;
    const section = heroSectionRef.current;
    if (!video || !section) return;

    let heroVisible = true;
    const sync = () => {
      if (heroLive && heroVisible && !document.hidden && !prefersReduced()) {
        video.play().catch(() => { });
      } else {
        video.pause();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        heroVisible = Boolean(entries[0]?.isIntersecting);
        sync();
      },
      { threshold: 0.1 }
    );

    observer.observe(section);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [heroLive]);

  // Hero entrance + scroll-scrubbed parallax
  useEffect(() => {
    const section = heroSectionRef.current;
    if (!section || !heroLive || prefersReduced()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo("[data-hero-eyebrow]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.05, ease: "power2.out" });
      gsap.fromTo("[data-hero-copy]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, delay: 0.75, ease: "power3.out", stagger: 0.12 });
      gsap.fromTo("[data-hero-cta]", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.85, delay: 1.0, ease: "power3.out" });
      gsap.fromTo("[data-hero-hud]", { opacity: 0 }, { opacity: 1, duration: 1.0, delay: 1.3, ease: "power2.out" });

      const scrub = {
        trigger: section,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };
      gsap.fromTo(
        "[data-hero-video]",
        { yPercent: -6, scale: 1.14 },
        { yPercent: 6, scale: 1.14, ease: "none", scrollTrigger: scrub }
      );
      gsap.to("[data-hero-content]", {
        yPercent: -10,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: { ...scrub, end: "bottom 35%" },
      });
    }, section);

    return () => ctx.revert();
  }, [heroLive]);

  return (
    <>
      {/* Chapter 01: The Gateway */}
      {showGateway && <CinematicPlayer onComplete={completeGateway} />}

      <ChapterRail hidden={!heroLive} />

      {/* Chapter 02: The Great Hall */}
      <section
        id="hall"
        ref={heroSectionRef}
        className="relative flex min-h-[calc(100vh-5rem)] w-full scroll-mt-20 flex-col justify-center px-6 py-24 md:px-14 lg:px-20"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
          <video
            ref={heroVideoRef}
            data-hero-video=""
            src="/assets/videos/entrance/great-hall-arrival.mp4"
            poster="/assets/images/posters/gateway-poster.webp"
            loop
            muted
            playsInline
            preload="metadata"
            className="h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/55 to-obsidian/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/70" />
        </div>

        <div
          data-hero-content=""
          className="pointer-events-auto max-w-xl space-y-6 lg:max-w-2xl"
        >
          <div data-hero-eyebrow="" className="flex items-center gap-3">
            <span className="h-px w-7 bg-antique-gold/70" />
            <p className="text-xs tracking-[0.34em] text-antique-gold uppercase">
              Beyond the Ordinary · Great Hall
            </p>
          </div>

          <EnchantedHeading
            text="Magic is brewing."
            as="h1"
            trigger="mount"
            ready={heroLive}
            delay={0.12}
            className="font-harry text-6xl leading-[0.94] tracking-wider text-parchment drop-shadow-[0_4px_24px_rgba(8,12,10,0.9)] sm:text-7xl lg:text-8xl"
          />

          <p
            data-hero-copy=""
            className="max-w-lg font-serif text-xl leading-relaxed text-parchment/85 sm:text-2xl"
          >
            Where every sip holds a spell, and every visit begins an adventure.
          </p>

          <div data-hero-cta="" className="flex flex-wrap gap-4 pt-2">
            <MagicalButton href="/menu" variant="primary">
              Explore the Menu
            </MagicalButton>
            <MagicalButton href="/reservations" variant="outline">
              Reserve a Table
            </MagicalButton>
          </div>

          <ul
            data-hero-copy=""
            className="flex flex-wrap gap-x-6 gap-y-2 pt-2 font-serif text-sm text-parchment/60"
          >
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-antique-gold/70">✦</span>
              Open daily, 10:00 AM to 11:30 PM
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="text-antique-gold/70">✦</span>
              Dine-in · Reserve · Delivery
            </li>
          </ul>
        </div>

        {/* Bottom HUD synchronized with the live 3D Great Hall */}
        <div
          data-hero-hud=""
          className="absolute right-6 bottom-8 left-6 flex flex-wrap items-center justify-between gap-4 text-[11px] tracking-[0.24em] uppercase md:right-14 md:left-14 lg:right-20 lg:left-20"
        >
          <div className="flex items-center gap-3 text-antique-gold/85">
            <span
              aria-hidden="true"
              className="relative h-8 w-5 overflow-hidden rounded-full border border-antique-gold/60"
            >
              <span className="absolute top-1.5 left-1/2 h-1.5 w-0.5 -translate-x-1/2 animate-bounce rounded bg-antique-gold motion-reduce:animate-none" />
            </span>
            <span>Scroll to Fly Through</span>
          </div>

          <div className="flex items-center gap-4 text-parchment/70">
            <span className="hidden sm:inline">Drag Chalice ✦ Click Snitch</span>
            <button
              type="button"
              onClick={() => setShowGateway(true)}
              className="pointer-events-auto border border-antique-gold/30 bg-obsidian/60 px-3 py-1 text-[10px] tracking-[0.2em] text-antique-gold transition-colors hover:border-antique-gold hover:text-candlelight"
            >
              Replay Entrance
            </button>
          </div>
        </div>
      </section>

      <MagicRibbon />

      {/* Chapter 03: The Signature Brew (framed left so the centered 3D chalice stays clear) */}
      <section
        id="elixir"
        className="flex min-h-[85vh] w-full scroll-mt-20 flex-col justify-center px-6 py-24 md:px-14 lg:px-20"
      >
        <Reveal className="pointer-events-auto max-w-md space-y-6">
          <p className="text-xs tracking-[0.32em] text-antique-gold uppercase">
            Chapter III · Signature Elixir
          </p>
          <EnchantedHeading
            text="Crafted with Enchantment"
            className="font-harry text-5xl leading-tight text-parchment sm:text-6xl"
          />
          <p className="font-serif text-lg leading-relaxed text-parchment/80">
            Warm butterscotch, toasted cinnamon, and velvety ivory foam, brewed
            fresh beneath the floating candles while the hall drifts past.
          </p>

          <FlavourMeters />

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
            <MagicalButton href="/menu" variant="primary">
              Order the Butterbeer
            </MagicalButton>
            <span className="font-serif text-sm text-parchment/60">
              $9.50 · ready in 4 min
            </span>
          </div>
        </Reveal>
      </section>

      {/* Chapter 04 & 05: Culinary Alchemy & Spellbook Portals */}
      <section
        id="feast"
        className="grid w-full scroll-mt-20 gap-10 px-6 py-20 md:px-14 lg:grid-cols-2 lg:px-20"
      >
        <Reveal>
          <SpatialCard className="pointer-events-auto flex h-full flex-col justify-between gap-6 p-7">
            <LazySceneVideo
              src="/assets/videos/food/burger-exploded.mp4"
              poster="/assets/images/posters/feast-poster.webp"
              label="Enchanted Feast culinary showcase"
            />
            <div className="relative space-y-4">
              <Numeral>IV</Numeral>
              <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
                Chapter IV · Culinary Alchemy
              </p>
              <EnchantedHeading
                text="The Enchanted Feast"
                className="font-harry text-4xl text-parchment sm:text-5xl"
              />
              <p className="font-serif text-lg leading-relaxed text-parchment/75">
                Artisan burgers, flaky golden pastries, and dark chocolate
                confections served with table-side magic.
              </p>
              <Chips items={["Wagyu", "Pastries", "Dark chocolate"]} />
              <MagicalButton href="/menu" variant="outline">
                Open Book of Brews
              </MagicalButton>
            </div>
          </SpatialCard>
        </Reveal>

        <Reveal delay={150}>
          <SpatialCard className="pointer-events-auto flex h-full flex-col justify-between gap-6 p-7">
            <LazySceneVideo
              src="/assets/videos/secrets/spellbook-reveal.mp4"
              poster="/assets/images/posters/spellbook-poster.webp"
              label="The Book of Brews spellbook"
            />
            <div className="relative space-y-4">
              <Numeral>V</Numeral>
              <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
                Chapter V · The Book of Brews
              </p>
              <EnchantedHeading
                text="Elixirs, Roasts & Curiosities"
                className="font-harry text-4xl text-parchment sm:text-5xl"
              />
              <p className="font-serif text-lg leading-relaxed text-parchment/75">
                Turn the parchment pages to discover signature Butterbrews,
                smoke-infused espressos, and house specials.
              </p>
              <Chips items={["Butterbrews", "Smoked espresso", "House specials"]} />
              <MagicalButton href="/dine-in" variant="outline">
                Table QR Ordering
              </MagicalButton>
            </div>
          </SpatialCard>
        </Reveal>
      </section>

      {/* Chapter 06 & 07: Potion Lab & Sorting Ceremony Portals */}
      <section
        id="alchemy"
        className="grid w-full scroll-mt-20 gap-10 px-6 py-20 md:px-14 lg:grid-cols-12 lg:px-20"
      >
        <Reveal className="lg:col-span-7">
          <SpatialCard className="pointer-events-auto flex h-full flex-col justify-between gap-6 p-7">
            <LazySceneVideo
              src="/assets/videos/potions/laboratory-entrance.mp4"
              poster="/assets/images/posters/potion-poster.webp"
              label="Potion Master's Laboratory"
            />
            <div className="relative space-y-4">
              <Numeral>VI</Numeral>
              <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
                Chapter VI · Interactive Alchemy
              </p>
              <EnchantedHeading
                text="The Potion Laboratory"
                className="font-harry text-4xl text-parchment sm:text-5xl"
              />
              <p className="font-serif text-lg leading-relaxed text-parchment/75">
                Select rare botanicals, starlight syrups, and shimmering
                essences to brew your custom elixir.
              </p>
              <Chips items={["Rare botanicals", "Starlight syrups", "Shimmering essences"]} />
              <MagicalButton href="/potion-lab" variant="primary">
                Enter Potion Lab
              </MagicalButton>
            </div>
          </SpatialCard>
        </Reveal>

        <Reveal className="lg:col-span-5" delay={150}>
          <SpatialCard className="pointer-events-auto flex h-full flex-col justify-between gap-6 p-7">
            <LazySceneVideo
              src="/assets/videos/houses/sorting-hat-awakening.mp4"
              poster="/assets/images/posters/sorting-poster.webp"
              label="The Sorting Ceremony"
            />
            <div className="relative space-y-4">
              <Numeral>VII</Numeral>
              <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
                Chapter VII · Four Houses, One Cup
              </p>
              <EnchantedHeading
                text="Discover Your House"
                className="font-harry text-4xl text-parchment sm:text-5xl"
              />
              <p className="font-serif text-lg leading-relaxed text-parchment/75">
                Take the Sorting Hat ceremony and earn loyalty points toward
                the House Cup.
              </p>
              <MagicalButton href="/houses" variant="outline">
                Begin Sorting
              </MagicalButton>
            </div>
          </SpatialCard>
        </Reveal>
      </section>

      <HouseCup />
      <StatsBand />

      {/* Chapter 08: Your Invitation */}
      <section id="seat" className="w-full scroll-mt-20 px-6 py-20 md:px-14 lg:px-20">
        <Reveal>
          <SpatialCard className="pointer-events-auto grid items-center gap-10 p-8 lg:grid-cols-2 lg:p-12">
            <div className="relative space-y-5">
              <Numeral>VIII</Numeral>
              <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
                Chapter VIII · Your Seat Awaits
              </p>
              <EnchantedHeading
                text="Dine-In, Reserve or Summon"
                className="font-harry text-4xl text-parchment sm:text-5xl"
              />
              <p className="font-serif text-lg leading-relaxed text-parchment/75">
                Reserve a candlelit table in the Great Hall, scan your table QR
                for instant service, or summon delivery straight to your door.
              </p>
              <Chips items={["Candlelit tables", "Table QR", "Delivery"]} />
              <div className="flex flex-wrap gap-4 pt-2">
                <MagicalButton href="/reservations" variant="primary">
                  Book a Table
                </MagicalButton>
                <MagicalButton href="/dine-in" variant="outline">
                  Dine-In Order
                </MagicalButton>
              </div>
              <p className="font-serif text-sm text-parchment/50">
                Open daily, 10:00 AM to 11:30 PM
              </p>
            </div>
            <LazySceneVideo
              src="/assets/videos/entrance/reservation-invitation.mp4"
              poster="/assets/images/posters/secrets-poster.webp"
              label="Candlelit dining invitation"
            />
          </SpatialCard>
        </Reveal>
      </section>
    </>
  );
}