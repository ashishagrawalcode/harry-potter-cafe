"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { HouseCrest } from "@/components/storefront/HouseCrest";
import { SpatialCard } from "@/components/ui/SpatialCard";
import { HOUSES, houseByName, type HouseName } from "@/data/houses";
import { readHouse, readName, saveName } from "@/lib/passport";

const MOCK_POINTS = 120; // replace with real loyalty data once the backend exists

const TIERS = [
  { name: "First Year", at: 0 },
  { name: "Prefect", at: 250 },
  { name: "Auror", at: 600 },
  { name: "Headmaster", at: 1200 },
];

export default function ProfilePage() {
  const [house, setHouse] = useState<HouseName | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setHouse(readHouse());
      setName(readName());
    });
  }, []);

  const h = houseByName(house);
  const ranked = [...HOUSES].sort((a, b) => b.points - a.points);
  const rank = h ? ranked.findIndex((x) => x.name === h.name) + 1 : null;

  const tierIndex = TIERS.reduce((acc, t, i) => (MOCK_POINTS >= t.at ? i : acc), 0);
  const tier = TIERS[tierIndex];
  const next = TIERS[tierIndex + 1];
  const progress = next ? ((MOCK_POINTS - tier.at) / (next.at - tier.at)) * 100 : 100;

  const achievements: {
    id: string;
    label: string;
    earned: boolean;
    hint: string;
    href?: string;
  }[] = [
      { id: "visit", label: "First Visit", earned: true, hint: "You walked through the door." },
      { id: "sorted", label: "Sorted", earned: Boolean(h), hint: "Take the Sorting ceremony.", href: "/houses" },
      { id: "potion", label: "Potion Maker", earned: false, hint: "Brew a custom elixir.", href: "/potion-lab" },
      { id: "table", label: "Great Hall Guest", earned: false, hint: "Reserve a table.", href: "/reservations" },
      { id: "feast", label: "Feast Master", earned: false, hint: "Order a full feast.", href: "/menu" },
      { id: "owl", label: "Night Owl", earned: false, hint: "Visit after 10 PM." },
    ];

  const accent = h?.color ?? "#f2bb68";

  return (
    <section className="grid w-full items-start gap-12 px-6 py-16 md:px-14 lg:grid-cols-12 lg:px-20">
      <div className="space-y-8 lg:col-span-7">
        <div className="space-y-2">
          <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">Wizard&apos;s Passport</p>
          <EnchantedHeading
            text="Your Magical Identity"
            as="h1"
            trigger="mount"
            className="font-harry text-5xl text-parchment sm:text-6xl"
          />
        </div>

        {/* Passport card */}
        <div
          className="relative grid gap-6 border bg-obsidian/70 p-7 sm:grid-cols-[auto_1fr]"
          style={{ borderColor: `${accent}66`, boxShadow: `0 0 40px -18px ${accent}` }}
        >
          <div className="flex flex-col items-center justify-center gap-2 sm:w-32">
            {h ? (
              <HouseCrest color={h.color} className="h-28 w-24" />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-antique-gold/50 text-3xl text-antique-gold/50"
              >
                ?
              </span>
            )}
            <span className="text-[10px] tracking-[0.22em] text-parchment/50 uppercase">
              {h ? h.name : "Unassigned"}
            </span>
          </div>

          <div className="space-y-5">
            <label className="block space-y-1">
              <span className="text-[10px] tracking-[0.24em] text-antique-gold uppercase">Wizard name</span>
              <input
                type="text"
                value={name}
                maxLength={32}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => saveName(name)}
                placeholder="Unnamed Wizard"
                className="w-full border-b border-antique-gold/30 bg-transparent py-1 font-display text-2xl text-parchment placeholder:text-parchment/30 focus:border-candlelight focus:outline-none"
              />
            </label>

            <dl className="grid grid-cols-3 gap-4">
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">House</dt>
                <dd className="mt-1 font-display text-lg" style={{ color: h ? h.color : "#f2bb68" }}>
                  {h ? h.name : "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">Rank</dt>
                <dd className="mt-1 font-display text-lg text-parchment">{tier.name}</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">Points</dt>
                <dd className="mt-1 font-display text-lg text-parchment tabular-nums">{MOCK_POINTS}</dd>
              </div>
            </dl>

            <div className="space-y-2">
              <div
                role="progressbar"
                aria-label={next ? `Progress to ${next.name}` : "Highest rank reached"}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="h-1.5 bg-antique-gold/15"
              >
                <div
                  className="h-full bg-gradient-to-r from-antique-gold to-candlelight shadow-[0_0_10px_rgba(242,187,104,0.6)] transition-[width] duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-parchment/55">
                {next
                  ? `${next.at - MOCK_POINTS} points to ${next.name}`
                  : "You have reached the highest rank."}
              </p>
            </div>
          </div>
        </div>

        {/* House status */}
        {h ? (
          <div className="flex flex-wrap items-center justify-between gap-4 border border-antique-gold/20 px-6 py-4">
            <p className="font-serif text-lg text-parchment/80">
              {h.name} is currently{" "}
              <span className="text-candlelight">
                #{rank} of {HOUSES.length}
              </span>{" "}
              in the House Cup.
            </p>
            <Link href="/houses" className="text-xs tracking-[0.18em] text-antique-gold uppercase underline-offset-4 hover:underline">
              View standings
            </Link>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 border border-dashed border-antique-gold/40 px-6 py-5">
            <p className="font-serif text-lg text-parchment/80">
              You haven&apos;t been sorted yet. Your house earns points with every order.
            </p>
            <Link
              href="/houses"
              className="rounded-full border border-antique-gold bg-antique-gold px-5 py-2 text-xs tracking-[0.16em] text-obsidian uppercase hover:opacity-90"
            >
              Begin Sorting
            </Link>
          </div>
        )}

        {/* Stamps */}
        <div className="space-y-4">
          <h2 className="text-xs tracking-[0.24em] text-antique-gold uppercase">
            Passport stamps · {achievements.filter((a) => a.earned).length} of {achievements.length}
          </h2>
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            {achievements.map((a, i) => {
              const body = (
                <>
                  <span
                    aria-hidden="true"
                    className={`flex h-20 w-20 items-center justify-center rounded-full border-2 text-2xl transition-transform ${a.earned
                        ? "border-candlelight text-candlelight shadow-[0_0_18px_rgba(242,187,104,0.45)]"
                        : "border-dashed border-antique-gold/25 text-antique-gold/25"
                      }`}
                    style={{ transform: `rotate(${(i % 2 ? 1 : -1) * (6 + i * 2)}deg)` }}
                  >
                    ✦
                  </span>
                  <span className={`text-sm ${a.earned ? "text-parchment" : "text-parchment/45"}`}>{a.label}</span>
                  <span className="text-[11px] text-parchment/45">
                    <span className="sr-only">{a.earned ? "Earned. " : "Locked. "}</span>
                    {a.earned ? "Earned" : a.hint}
                  </span>
                </>
              );
              return (
                <li key={a.id}>
                  {!a.earned && a.href ? (
                    <Link href={a.href} className="flex flex-col items-center gap-2 text-center hover:[&>span:first-child]:border-antique-gold/60">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-center">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <SpatialCard className="p-6 lg:col-span-5 lg:sticky lg:top-28">
        <LazySceneVideo
          src="/assets/videos/secrets/crystal-ball.mp4"
          poster="/assets/images/posters/secrets-poster.webp"
          label="Divination Crystal Ball"
        />
      </SpatialCard>
    </section>
  );
}