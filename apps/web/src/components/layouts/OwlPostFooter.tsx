"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";

gsap.registerPlugin(ScrollTrigger);

export function OwlPostFooter() {
  const footerRef = useRef<HTMLElement>(null);
  const [email, setEmail] = useState("");
  const [sealed, setSealed] = useState(false);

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
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <footer
      ref={footerRef}
      style={{ perspective: "900px" }}
      className="relative overflow-hidden border-t border-antique-gold/30 bg-gradient-to-b from-obsidian/95 via-midnight-forest/95 to-obsidian px-6 py-20 backdrop-blur-md md:px-14 lg:px-20"
    >
      <div className="grid w-full gap-12 md:grid-cols-4">
        <div data-owl-reveal="" className="space-y-4 md:col-span-2">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-burgundy bg-burgundy/40 font-harry text-lg text-candlelight shadow-[0_0_20px_rgba(112,42,56,0.5)]"
            >
              ✦
            </span>
            <EnchantedHeading
              text="The Forbidden Brew"
              as="h3"
              className="font-harry text-4xl tracking-wider text-antique-gold"
            />
          </div>
          <p className="max-w-md font-serif text-base leading-relaxed text-parchment/75">
            Dispatch an Owl Post to receive seasonal elixir announcements,
            secret room invitations, and House Cup updates.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) setSealed(true);
            }}
            className="flex max-w-md flex-wrap gap-3 pt-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Dispatch your Owl Post email..."
              aria-label="Owl Post newsletter email"
              className="min-w-0 flex-1 border border-antique-gold/35 bg-obsidian/80 px-4 py-2.5 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none"
            />
            <MagicalButton type="submit" variant="primary">
              {sealed ? "Sealed ✦" : "Seal"}
            </MagicalButton>
          </form>
        </div>

        <div data-owl-reveal="" className="space-y-2.5 text-sm text-parchment/75">
          <p className="text-xs tracking-[0.22em] text-antique-gold uppercase">
            Destinations
          </p>
          <ul className="space-y-1.5">
            <li>
              <Link href="/menu" className="hover:text-candlelight">
                ✦ Book of Brews
              </Link>
            </li>
            <li>
              <Link href="/potion-lab" className="hover:text-candlelight">
                ✦ Potion Laboratory
              </Link>
            </li>
            <li>
              <Link href="/houses" className="hover:text-candlelight">
                ✦ Sorting Ceremony
              </Link>
            </li>
            <li>
              <Link href="/reservations" className="hover:text-candlelight">
                ✦ Great Hall Tables
              </Link>
            </li>
          </ul>
        </div>

        <div data-owl-reveal="" className="space-y-3 text-sm text-parchment/75">
          <p className="text-xs tracking-[0.22em] text-antique-gold uppercase">
            Hours &amp; Compass
          </p>
          <p>Diagon Alleyway, No. 9¾</p>
          <p>Daily: 10:00 AM — 11:30 PM</p>
          <MagicalButton
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            variant="outline"
            className="mt-2"
          >
            Return to Top
          </MagicalButton>
        </div>
      </div>
    </footer>
  );
}
