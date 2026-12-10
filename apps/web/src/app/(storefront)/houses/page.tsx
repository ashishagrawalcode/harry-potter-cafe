"use client";

import { useState } from "react";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";

const HOUSES = [
  { name: "Gryffindor", points: 4820, accent: "#702a38" },
  { name: "Slytherin", points: 4690, accent: "#234b36" },
  { name: "Ravenclaw", points: 4510, accent: "#2b4570" },
  { name: "Hufflepuff", points: 4380, accent: "#c4a264" },
];

export default function HousesPage() {
  const [sortedHouse, setSortedHouse] = useState<string | null>(null);

  return (
    <section className="mx-auto max-w-5xl space-y-12 px-6 py-16">
      <div className="space-y-3">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          Sorting Ceremony &amp; House Cup
        </p>
        <EnchantedHeading
          text="Discover Your House"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      <LazySceneVideo
        src="/assets/videos/houses/sorting-hat-awakening.mp4"
        poster="/assets/images/posters/sorting-poster.webp"
        label="The Sorting Hat Ceremony"
      />

      <div className="rounded-2xl border border-antique-gold/25 bg-midnight-forest/65 p-8">
        <h2 className="font-display text-2xl text-parchment">
          Which trait guides your magic?
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[
            { label: "Daring & Chivalry", house: "Gryffindor" },
            { label: "Ambition & Cunning", house: "Slytherin" },
            { label: "Wit & Wisdom", house: "Ravenclaw" },
            { label: "Loyalty & Patience", house: "Hufflepuff" },
          ].map((opt) => (
            <button
              key={opt.house}
              type="button"
              onClick={() => setSortedHouse(opt.house)}
              className="rounded-xl border border-antique-gold/30 bg-obsidian/60 p-4 text-left font-serif text-lg text-parchment transition-colors hover:border-antique-gold"
            >
              {opt.label}
            </button>
          ))}
        </div>

        {sortedHouse && (
          <p className="mt-6 font-harry text-3xl text-antique-gold">
            The Sorting Hat proclaims: {sortedHouse}!
          </p>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-2xl text-parchment">
          House Cup Leaderboard (Mock)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {HOUSES.map((h) => (
            <div
              key={h.name}
              className="flex items-center justify-between rounded-xl border border-antique-gold/20 bg-midnight-forest/60 p-5"
            >
              <span className="font-display text-lg text-parchment">
                {h.name}
              </span>
              <span className="text-sm font-semibold text-antique-gold">
                {h.points.toLocaleString()} pts
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
