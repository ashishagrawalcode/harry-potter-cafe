"use client";

import { useEffect, useRef, useState } from "react";
import { CinematicPlayer } from "@/components/storefront/CinematicPlayer";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { SpatialCard } from "@/components/ui/SpatialCard";

export default function StorefrontHomePage() {
  const [showGateway, setShowGateway] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return !sessionStorage.getItem("tfb_gateway_seen");
    } catch {
      return true;
    }
  });

  const heroSectionRef = useRef<HTMLElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    const section = heroSectionRef.current;
    if (!video || !section) return;

    let heroVisible = true;
    const syncHeroVideo = () => {
      if (!showGateway && heroVisible && !document.hidden) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        heroVisible = Boolean(entries[0]?.isIntersecting);
        syncHeroVideo();
      },
      { threshold: 0.1 }
    );

    observer.observe(section);
    document.addEventListener("visibilitychange", syncHeroVideo);
    syncHeroVideo();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncHeroVideo);
    };
  }, [showGateway]);

  return (
    <>
      {/* Chapter 01 — The Gateway */}
      {showGateway && (
        <CinematicPlayer onComplete={() => setShowGateway(false)} />
      )}

      {/* Chapter 02 — The Great Hall (5-layer hybrid cinematic hero) */}
      <section
        ref={heroSectionRef}
        className="relative flex min-h-[calc(100vh-5rem)] w-full flex-col justify-center px-6 py-24 md:px-14 lg:px-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 overflow-hidden"
        >
          <video
            ref={heroVideoRef}
            src="/assets/videos/entrance/great-hall-arrival.mp4"
            poster="/assets/images/posters/gateway-poster.webp"
            loop
            muted
            playsInline
            preload="metadata"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/65" />
        </div>

        <div className="pointer-events-auto max-w-2xl space-y-6">
          <p className="text-xs tracking-[0.32em] text-antique-gold uppercase">
            Beyond the Ordinary
          </p>
          <EnchantedHeading
            text="Magic is brewing."
            as="h1"
            trigger="mount"
            className="font-harry text-6xl leading-none tracking-wider text-parchment sm:text-7xl lg:text-8xl"
          />
          <p className="font-serif text-xl leading-relaxed text-parchment/85 sm:text-2xl">
            Where every sip holds a spell, and every visit begins an adventure.
            Drag the levitating Butterbeer or catch the Golden Snitch in the
            hall.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <MagicalButton href="/menu" variant="primary">
              Explore the Menu
            </MagicalButton>
            <MagicalButton href="/reservations" variant="outline">
              Reserve a Table
            </MagicalButton>
          </div>
        </div>

        <div className="absolute bottom-8 left-6 flex items-center gap-3 text-[11px] tracking-[0.28em] text-antique-gold/80 uppercase md:left-14 lg:left-20">
          <span className="h-px w-8 bg-antique-gold/50" />
          <span>Scroll to Discover</span>
        </div>
      </section>

      {/* Chapter 03 — The Signature Brew (centered open composition around 3D beverage) */}
      <section className="flex min-h-[75vh] w-full flex-col items-start justify-end px-6 py-24 md:items-center md:px-14 md:text-center lg:px-20">
        <div className="pointer-events-auto max-w-2xl space-y-5">
          <p className="text-xs tracking-[0.32em] text-antique-gold uppercase">
            Chapter III · Signature Elixir
          </p>
          <EnchantedHeading
            text="Crafted with Enchantment"
            className="font-harry text-5xl leading-tight text-parchment sm:text-6xl"
          />
          <p className="font-serif text-lg leading-relaxed text-parchment/75">
            Warm butterscotch, toasted cinnamon, and velvety ivory foam—brewed
            fresh beneath the floating candles of the Great Hall.
          </p>
        </div>
      </section>

      {/* Chapter 04 & 05 — Culinary Alchemy & Spellbook Portals */}
      <section className="grid w-full gap-10 px-6 py-20 md:px-14 lg:grid-cols-2 lg:px-20">
        <SpatialCard className="pointer-events-auto flex flex-col justify-between gap-6 p-7">
          <LazySceneVideo
            src="/assets/videos/food/burger-exploded.mp4"
            poster="/assets/images/posters/feast-poster.webp"
            label="Enchanted Feast culinary showcase"
          />
          <div className="space-y-4">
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
            <MagicalButton href="/menu" variant="outline">
              Open Book of Brews
            </MagicalButton>
          </div>
        </SpatialCard>

        <SpatialCard className="pointer-events-auto flex flex-col justify-between gap-6 p-7">
          <LazySceneVideo
            src="/assets/videos/secrets/spellbook-reveal.mp4"
            poster="/assets/images/posters/spellbook-poster.webp"
            label="The Book of Brews spellbook"
          />
          <div className="space-y-4">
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
            <MagicalButton href="/dine-in" variant="outline">
              Table QR Ordering
            </MagicalButton>
          </div>
        </SpatialCard>
      </section>

      {/* Chapter 06 & 07 — Potion Lab & Sorting Ceremony Portals */}
      <section className="grid w-full gap-10 px-6 py-20 md:px-14 lg:grid-cols-12 lg:px-20">
        <SpatialCard className="pointer-events-auto flex flex-col justify-between gap-6 p-7 lg:col-span-7">
          <LazySceneVideo
            src="/assets/videos/potions/laboratory-entrance.mp4"
            poster="/assets/images/posters/potion-poster.webp"
            label="Potion Master's Laboratory"
          />
          <div className="space-y-4">
            <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
              Chapter VI · Interactive Alchemy
            </p>
            <EnchantedHeading
              text="The Potion Laboratory"
              className="font-harry text-4xl text-parchment sm:text-5xl"
            />
            <p className="font-serif text-lg leading-relaxed text-parchment/75">
              Select rare botanicals, starlight syrups, and shimmering essences
              to brew your custom elixir.
            </p>
            <MagicalButton href="/potion-lab" variant="primary">
              Enter Potion Lab
            </MagicalButton>
          </div>
        </SpatialCard>

        <SpatialCard className="pointer-events-auto flex flex-col justify-between gap-6 p-7 lg:col-span-5">
          <LazySceneVideo
            src="/assets/videos/houses/sorting-hat-awakening.mp4"
            poster="/assets/images/posters/sorting-poster.webp"
            label="The Sorting Ceremony"
          />
          <div className="space-y-4">
            <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
              Chapter VII · Four Houses, One Cup
            </p>
            <EnchantedHeading
              text="Discover Your House"
              className="font-harry text-4xl text-parchment sm:text-5xl"
            />
            <p className="font-serif text-lg leading-relaxed text-parchment/75">
              Take the Sorting Hat ceremony and earn loyalty points toward the
              House Cup.
            </p>
            <MagicalButton href="/houses" variant="outline">
              Begin Sorting
            </MagicalButton>
          </div>
        </SpatialCard>
      </section>

      {/* Chapter 08 — Your Invitation */}
      <section className="w-full px-6 py-20 md:px-14 lg:px-20">
        <SpatialCard className="pointer-events-auto grid items-center gap-10 p-8 lg:grid-cols-2 lg:p-12">
          <div className="space-y-5">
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
            <div className="flex flex-wrap gap-4 pt-2">
              <MagicalButton href="/reservations" variant="primary">
                Book a Table
              </MagicalButton>
              <MagicalButton href="/dine-in" variant="outline">
                Dine-In Order
              </MagicalButton>
            </div>
          </div>
          <LazySceneVideo
            src="/assets/videos/entrance/reservation-invitation.mp4"
            poster="/assets/images/posters/secrets-poster.webp"
            label="Candlelit dining invitation"
          />
        </SpatialCard>
      </section>
    </>
  );
}
