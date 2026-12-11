"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { SpatialCard } from "@/components/ui/SpatialCard";
import { useCartStore } from "@/stores/useCartStore";
import { flyToTrunk } from "@/lib/flyToTrunk";

type Stat = "sweet" | "warm" | "calm" | "spark";
const STAT_LABEL: Record<Stat, string> = {
  sweet: "Sweetness",
  warm: "Warmth",
  calm: "Calm",
  spark: "Sparkle",
};

const INGREDIENTS: {
  id: string;
  name: string;
  note: string;
  color: string;
  price: number;
  stats: Record<Stat, number>;
}[] = [
    { id: "starlight", name: "Starlight Essence", note: "Soft vanilla shimmer", color: "#c4a264", price: 2.5, stats: { sweet: 1, warm: 0, calm: 1, spark: 2 } },
    { id: "emerald-mint", name: "Emerald Mint", note: "Cool, green, clarifying", color: "#2f9a68", price: 1.75, stats: { sweet: 0, warm: 0, calm: 2, spark: 1 } },
    { id: "phoenix-ash", name: "Phoenix Cinnamon", note: "Smoky, rising heat", color: "#e8883a", price: 2.25, stats: { sweet: 1, warm: 2, calm: 0, spark: 1 } },
    { id: "crimson-berry", name: "Burgundy Berry", note: "Tart, jewel-dark", color: "#8a2f44", price: 2.0, stats: { sweet: 2, warm: 1, calm: 0, spark: 0 } },
    { id: "moonpetal", name: "Moonpetal Lavender", note: "Floral and hushed", color: "#8d78c9", price: 2.0, stats: { sweet: 0, warm: 0, calm: 2, spark: 1 } },
    { id: "silver-honey", name: "Silver Honey", note: "Slow, golden sweetness", color: "#e8d9a8", price: 2.75, stats: { sweet: 2, warm: 1, calm: 1, spark: 0 } },
    { id: "frost-thistle", name: "Frost Thistle", note: "Crisp winter bite", color: "#7fc4d8", price: 2.25, stats: { sweet: 0, warm: 0, calm: 1, spark: 2 } },
    { id: "dragon-vanilla", name: "Dragon Vanilla", note: "Deep, spiced, round", color: "#d8a15a", price: 1.5, stats: { sweet: 2, warm: 2, calm: 0, spark: 0 } },
  ];

const BASES = [
  { id: "milk", label: "Warm Milk", note: "Creamy and comforting", price: 0 },
  { id: "spring", label: "Sparkling Spring", note: "Light and effervescent", price: 0.5 },
  { id: "cold", label: "Moonlit Cold-Steep", note: "Smooth, slow-brewed", price: 0.75 },
];

const SIZES = [
  { id: "vial", label: "Vial", note: "120 ml", price: -1.5, level: 0.4 },
  { id: "flask", label: "Flask", note: "250 ml", price: 0, level: 0.62 },
  { id: "cauldron", label: "Cauldron", note: "500 ml", price: 3.5, level: 0.85 },
];

const BASE_PRICE = 8.0;
const MAX_ESSENCES = 4;
const GLASS =
  "M50 14 V44 C30 58 18 78 18 102 C18 134 38 152 60 152 C82 152 102 134 102 102 C102 78 90 58 70 44 V14 Z";

const CSS = `
@keyframes pl-bubble { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .8; } 100% { transform: translateY(-70px); opacity: 0; } }
@keyframes pl-shake { 0%,100% { transform: rotate(0); } 20% { transform: rotate(-5deg); } 40% { transform: rotate(5deg); } 60% { transform: rotate(-4deg); } 80% { transform: rotate(3deg); } }
@keyframes pl-pop { 0% { transform: translateY(0); } 35% { transform: translateY(-16px) rotate(-12deg); } 100% { transform: translateY(0) rotate(0); } }
@keyframes pl-spark { 0% { transform: translate(0,0) scale(1); opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(0); opacity: 0; } }
.pl-bubble { animation: pl-bubble 3.2s ease-in infinite; }
.pl-shake { transform-origin: 50% 90%; animation: pl-shake .5s ease-in-out infinite; }
.pl-pop { transform-box: fill-box; transform-origin: 50% 100%; animation: pl-pop .7s cubic-bezier(.22,1,.36,1); }
.pl-spark { animation: pl-spark 1s ease-out forwards; }
@media (prefers-reduced-motion: reduce) { .pl-bubble, .pl-shake, .pl-pop, .pl-spark { animation: none; } }
`;

const BUBBLES = [
  { cx: 40, r: 2.5, d: "0s" },
  { cx: 55, r: 3.5, d: "0.8s" },
  { cx: 70, r: 2, d: "1.5s" },
  { cx: 82, r: 3, d: "0.4s" },
  { cx: 48, r: 2, d: "2.1s" },
  { cx: 64, r: 2.8, d: "1.1s" },
];

function Flask({
  colors,
  level,
  shaking,
  bottled,
}: {
  colors: string[];
  level: number;
  shaking: boolean;
  bottled: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const stops = colors.length ? colors : ["#1f4a37"];
  const glow = colors[0] ?? "#234b36";

  return (
    <div className="relative flex h-60 w-44 items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at 50% 62%, ${glow}66, transparent 65%)`,
          opacity: colors.length ? 1 : 0.35,
        }}
      />
      <svg
        viewBox="0 0 120 160"
        className={`relative h-56 w-auto ${shaking ? "pl-shake" : ""}`}
        role="img"
        aria-label={
          colors.length
            ? `A flask of potion blended from ${colors.length} essences`
            : "An empty flask with a plain base"
        }
      >
        <defs>
          <clipPath id={`${id}-c`}>
            <path d={GLASS} />
          </clipPath>
          <linearGradient id={`${id}-l`} x1="0" y1="0" x2="0" y2="1">
            {stops.length === 1 ? (
              <>
                <stop offset="0" stopColor={stops[0]} />
                <stop offset="1" stopColor={stops[0]} />
              </>
            ) : (
              stops.map((c, i) => (
                <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
              ))
            )}
          </linearGradient>
          <linearGradient id={`${id}-d`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#080c0a" stopOpacity="0" />
            <stop offset="1" stopColor="#080c0a" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        <g clipPath={`url(#${id}-c)`}>
          <g
            style={{
              transform: `translateY(${(1 - level) * 100}px)`,
              transition: "transform .9s cubic-bezier(.22,1,.36,1)",
            }}
          >
            <rect x="0" y="50" width="120" height="112" fill={`url(#${id}-l)`} />
            <rect x="0" y="50" width="120" height="112" fill={`url(#${id}-d)`} />
            <ellipse cx="60" cy="50" rx="46" ry="3" fill="#fff" opacity="0.2" />
            {BUBBLES.map((b, i) => (
              <circle
                key={i}
                className="pl-bubble"
                cx={b.cx}
                cy="138"
                r={b.r}
                fill="#fff"
                opacity="0.7"
                style={{ animationDelay: b.d }}
              />
            ))}
          </g>
        </g>

        <path d={GLASS} fill="rgba(255,255,255,0.04)" stroke="#f2bb68" strokeOpacity="0.7" strokeWidth="1.2" />
        <path d="M30 96 C30 80 38 66 50 56" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" fill="none" />
        <g className={bottled ? "pl-pop" : ""}>
          <rect x="47" y="2" width="26" height="13" rx="2" fill="#9a6a34" stroke="#f2bb68" strokeOpacity="0.5" />
        </g>
      </svg>

      {bottled &&
        Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <span
              key={i}
              aria-hidden="true"
              className="pl-spark absolute top-1/2 left-1/2 h-1.5 w-1.5 rounded-full bg-candlelight shadow-[0_0_8px_2px_rgba(242,187,104,0.8)]"
              style={
                {
                  "--dx": `${Math.cos(a) * 80}px`,
                  "--dy": `${Math.sin(a) * 80}px`,
                } as React.CSSProperties
              }
            />
          );
        })}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="flex items-center gap-3 text-xs tracking-[0.24em] text-antique-gold uppercase">
        <span className="flex h-6 w-6 items-center justify-center border border-antique-gold/50 text-[11px]">{n}</span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export default function PotionLabPage() {
  const [selected, setSelected] = useState<string[]>(["starlight"]);
  const [baseId, setBaseId] = useState("milk");
  const [sizeId, setSizeId] = useState("flask");
  const [intensity, setIntensity] = useState(3);
  const [customName, setCustomName] = useState("");
  const [bottling, setBottling] = useState(false);
  const [bottled, setBottled] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const touch = () => setBottled(false);

  const active = selected
    .map((id) => INGREDIENTS.find((i) => i.id === id))
    .filter((i): i is (typeof INGREDIENTS)[number] => Boolean(i));
  const base = BASES.find((b) => b.id === baseId)!;
  const size = SIZES.find((s) => s.id === sizeId)!;
  const atMax = selected.length >= MAX_ESSENCES;

  const total = BASE_PRICE + base.price + size.price + active.reduce((s, i) => s + i.price, 0);

  const stats = (Object.keys(STAT_LABEL) as Stat[]).map((k) => ({
    k,
    v: Math.min(5, Math.round((active.reduce((s, i) => s + i.stats[k], 0) * intensity) / 3)),
  }));

  const short = active.map((i) => i.name.split(" ")[0]);
  const autoName =
    short.length === 0
      ? "Unflavoured Tonic"
      : short.length === 1
        ? `Essence of ${short[0]}`
        : short.length === 2
          ? `${short[0]} & ${short[1]} Elixir`
          : `Draught of ${short.slice(0, -1).join(", ")} & ${short[short.length - 1]}`;
  const potionName = customName.trim() || autoName;

  const toggle = (id: string) => {
    touch();
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_ESSENCES ? prev : [...prev, id]
    );
  };

  const surprise = () => {
    touch();
    const pool = [...INGREDIENTS].sort(() => Math.random() - 0.5);
    setSelected(pool.slice(0, 2 + Math.floor(Math.random() * 2)).map((i) => i.id));
    setBaseId(BASES[Math.floor(Math.random() * BASES.length)].id);
    setSizeId(SIZES[Math.floor(Math.random() * SIZES.length)].id);
    setIntensity(1 + Math.floor(Math.random() * 5));
  };

  const bottle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    setBottling(true);
    timer.current = setTimeout(() => {
      setBottling(false);
      flyToTrunk(btn, () =>
        addItem({
          id: `custom-potion-${baseId}-${sizeId}-i${intensity}-${[...selected].sort().join("-") || "plain"}`,
          name: `${potionName} (${size.label})`,
          price: total,
        })
      );
      setBottled(true);
    }, 750);
  };

  const stageVideo = bottled
    ? "/assets/videos/potions/potion-ready.mp4"
    : active.length >= 3
      ? "/assets/videos/potions/potion-brewing.mp4"
      : active.length >= 1
        ? "/assets/videos/potions/floating-ingredients.mp4"
        : "/assets/videos/potions/laboratory-entrance.mp4";

  return (
    <>
      <style>{CSS}</style>
      <section className="grid w-full items-start gap-12 px-6 py-16 md:px-14 lg:grid-cols-[1.1fr_0.9fr] lg:px-20">
        <div className="space-y-9">
          <div className="space-y-4">
            <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">Custom Alchemy</p>
            <EnchantedHeading
              text="The Potion Laboratory"
              as="h1"
              trigger="mount"
              className="font-harry text-5xl text-parchment sm:text-6xl"
            />
            <p className="font-serif text-lg text-parchment/75">
              Choose a base, pick up to four essences and set the strength. The flask on the right
              shows what you&apos;re brewing.
            </p>
          </div>

          <Step n={1} title="Choose a base">
            <div role="radiogroup" aria-label="Base" className="grid gap-3 sm:grid-cols-3">
              {BASES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={baseId === b.id}
                  onClick={() => {
                    touch();
                    setBaseId(b.id);
                  }}
                  className={`card-enchanted p-4 text-left ${baseId === b.id ? "border-candlelight bg-antique-gold/15" : ""}`}
                >
                  <span className="block font-display text-sm text-parchment">{b.label}</span>
                  <span className="mt-1 block text-xs text-parchment/60">{b.note}</span>
                  {b.price > 0 && <span className="mt-1 block text-xs text-antique-gold">+${b.price.toFixed(2)}</span>}
                </button>
              ))}
            </div>
          </Step>

          <Step n={2} title={`Add essences (${selected.length}/${MAX_ESSENCES})`}>
            <div className="grid gap-3 sm:grid-cols-2">
              {INGREDIENTS.map((ing) => {
                const on = selected.includes(ing.id);
                const blocked = !on && atMax;
                return (
                  <button
                    key={ing.id}
                    type="button"
                    aria-pressed={on}
                    aria-disabled={blocked}
                    onClick={() => !blocked && toggle(ing.id)}
                    className={`card-enchanted flex items-center gap-4 p-4 text-left ${on ? "border-candlelight bg-antique-gold/15" : ""
                      } ${blocked ? "opacity-40" : ""}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-9 w-9 shrink-0 rounded-full border border-antique-gold/50"
                      style={{
                        background: `radial-gradient(circle at 35% 30%, ${ing.color}, #080c0a 120%)`,
                        boxShadow: on ? `0 0 16px ${ing.color}99` : "none",
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-sm text-parchment">{ing.name}</span>
                      <span className="block truncate text-xs text-parchment/55">{ing.note}</span>
                    </span>
                    <span className="text-xs text-antique-gold">+${ing.price.toFixed(2)}</span>
                  </button>
                );
              })}
            </div>
            <p className="min-h-5 text-xs text-parchment/50" role="status">
              {atMax ? "That's the limit. Remove an essence to try another." : ""}
            </p>
          </Step>

          <Step n={3} title="Size and strength">
            <div role="radiogroup" aria-label="Size" className="grid gap-3 sm:grid-cols-3">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={sizeId === s.id}
                  onClick={() => {
                    touch();
                    setSizeId(s.id);
                  }}
                  className={`card-enchanted p-4 text-left ${sizeId === s.id ? "border-candlelight bg-antique-gold/15" : ""}`}
                >
                  <span className="block font-display text-sm text-parchment">{s.label}</span>
                  <span className="mt-1 block text-xs text-parchment/60">{s.note}</span>
                  <span className="mt-1 block text-xs text-antique-gold">
                    {s.price === 0 ? "Standard" : `${s.price > 0 ? "+" : "−"}$${Math.abs(s.price).toFixed(2)}`}
                  </span>
                </button>
              ))}
            </div>
            <label className="block space-y-2">
              <span className="flex items-center justify-between text-xs tracking-[0.18em] text-parchment/70 uppercase">
                Intensity
                <span className="text-candlelight">{["Whisper", "Gentle", "Balanced", "Strong", "Fierce"][intensity - 1]}</span>
              </span>
              <input
                type="range"
                min={1}
                max={5}
                value={intensity}
                onChange={(e) => {
                  touch();
                  setIntensity(Number(e.target.value));
                }}
                className="w-full accent-[#f2bb68]"
              />
            </label>
          </Step>

          <Step n={4} title="Name your elixir">
            <input
              type="text"
              value={customName}
              maxLength={28}
              onChange={(e) => {
                touch();
                setCustomName(e.target.value);
              }}
              placeholder={autoName}
              aria-label="Potion name"
              className="w-full max-w-md rounded-lg border border-antique-gold/30 bg-obsidian/70 px-4 py-2.5 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none"
            />
          </Step>
        </div>

        {/* Stage */}
        <div className="lg:sticky lg:top-28">
          <SpatialCard className="space-y-6 p-6">
            <LazySceneVideo
              key={stageVideo}
              src={stageVideo}
              poster="/assets/images/posters/potion-poster.webp"
              label="Potion Master's Laboratory"
            />

            <div className="grid items-center gap-4 sm:grid-cols-[auto_1fr]">
              <div className="flex justify-center">
                <Flask
                  colors={active.map((i) => i.color)}
                  level={size.level}
                  shaking={bottling}
                  bottled={bottled}
                />
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-antique-gold uppercase">Your elixir</p>
                  <p className="font-harry text-3xl leading-tight text-candlelight">{potionName}</p>
                  <p className="text-xs text-parchment/55">
                    {base.label} · {size.label}
                  </p>
                </div>
                <dl className="space-y-2">
                  {stats.map((s) => (
                    <div key={s.k} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
                      <dt className="text-[10px] tracking-[0.18em] text-parchment/65 uppercase">{STAT_LABEL[s.k]}</dt>
                      <dd className="h-1 bg-antique-gold/15">
                        <span className="sr-only">{s.v} out of 5</span>
                        <span
                          aria-hidden="true"
                          className="block h-full bg-gradient-to-r from-antique-gold to-candlelight shadow-[0_0_8px_rgba(242,187,104,0.6)] transition-[width] duration-700"
                          style={{ width: `${s.v * 20}%` }}
                        />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-antique-gold/15 pt-5">
              <span className="font-display text-3xl text-antique-gold tabular-nums">${total.toFixed(2)}</span>
              {bottled ? (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span role="status" className="text-candlelight">Bottled and added ✦</span>
                  <Link href="/cart" className="underline underline-offset-4 text-parchment/80 hover:text-candlelight">
                    Open Trunk
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBottled(false)}
                    className="rounded-full border border-antique-gold/40 px-4 py-1.5 text-xs tracking-[0.16em] text-antique-gold uppercase hover:bg-antique-gold hover:text-obsidian"
                  >
                    Brew another
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={surprise}
                    className="rounded-full border border-antique-gold/30 px-4 py-2.5 text-xs tracking-[0.16em] text-parchment/80 uppercase transition-colors hover:border-antique-gold hover:text-candlelight"
                  >
                    Surprise me
                  </button>
                  <button
                    type="button"
                    onClick={bottle}
                    disabled={bottling}
                    className="rounded-full border border-antique-gold bg-antique-gold px-6 py-2.5 text-xs tracking-[0.16em] text-obsidian uppercase transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {bottling ? "Bottling…" : "Bottle & Add to Trunk"}
                  </button>
                </div>
              )}
            </div>
          </SpatialCard>
        </div>
      </section>
    </>
  );
}