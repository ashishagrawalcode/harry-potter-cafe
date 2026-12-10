"use client";

import { useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { MagicalButton } from "@/components/ui/MagicalButton";

export default function DineInPage() {
  const [tableNo, setTableNo] = useState("");
  const [activeTable, setActiveTable] = useState<string | null>(null);

  return (
    <section className="mx-auto max-w-3xl space-y-8 px-6 py-16">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          Table Service
        </p>
        <EnchantedHeading
          text="Dine-In Ordering"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      <LazySceneVideo
        src="/assets/videos/secrets/golden-snitch.mp4"
        poster="/assets/images/posters/secrets-poster.webp"
        label="Golden Snitch table service"
      />

      <div className="space-y-5 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-8">
        <p className="font-serif text-lg text-parchment/80">
          Enter your table number to start a mock dine-in session.
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={tableNo}
            onChange={(e) => setTableNo(e.target.value)}
            placeholder="Table # (e.g. 9)"
            className="rounded-lg border border-antique-gold/30 bg-obsidian/70 px-4 py-2.5 text-sm text-parchment"
          />
          <MagicalButton
            onClick={() => tableNo.trim() && setActiveTable(tableNo.trim())}
          >
            Start Session
          </MagicalButton>
        </div>
        {activeTable && (
          <p className="text-sm text-antique-gold">
            Mock session active for Table #{activeTable}.{" "}
            <Link href="/menu" className="underline">
              Browse Menu
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
