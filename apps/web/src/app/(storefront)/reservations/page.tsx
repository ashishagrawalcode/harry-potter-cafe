"use client";

import { useState } from "react";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { MagicalButton } from "@/components/ui/MagicalButton";

export default function ReservationsPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <section className="mx-auto max-w-3xl space-y-8 px-6 py-16">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          Great Hall Seating
        </p>
        <EnchantedHeading
          text="Reserve a Table"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      <LazySceneVideo
        src="/assets/videos/entrance/reservation-invitation.mp4"
        poster="/assets/images/posters/secrets-poster.webp"
        label="Candlelit Great Hall dining invitation"
      />

      {submitted ? (
        <div className="space-y-3 rounded-2xl border border-antique-gold/40 bg-midnight-forest/70 p-8">
          <p className="font-harry text-3xl text-antique-gold">
            Owl Post Dispatched
          </p>
          <p className="font-serif text-lg text-parchment/80">
            Your mock reservation request has been recorded for preview. Real
            booking confirmation activates in Phase 2+.
          </p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="space-y-5 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs tracking-wider text-antique-gold uppercase">
              Guest Name
              <input
                required
                type="text"
                placeholder="Hermione Granger"
                className="w-full rounded-lg border border-antique-gold/30 bg-obsidian/70 px-4 py-2.5 text-sm text-parchment"
              />
            </label>
            <label className="space-y-1.5 text-xs tracking-wider text-antique-gold uppercase">
              Party Size
              <input
                required
                type="number"
                min={1}
                max={12}
                defaultValue={2}
                className="w-full rounded-lg border border-antique-gold/30 bg-obsidian/70 px-4 py-2.5 text-sm text-parchment"
              />
            </label>
          </div>
          <MagicalButton type="submit">Request Table</MagicalButton>
        </form>
      )}
    </section>
  );
}
