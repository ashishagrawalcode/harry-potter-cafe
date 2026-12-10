"use client";

import { useEffect, useState } from "react";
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

export function StorefrontNavigation() {
  const pathname = usePathname();
  const isAudioMuted = useStorefrontStore((s) => s.isAudioMuted);
  const toggleAudio = useStorefrontStore((s) => s.toggleAudio);
  const cartCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.quantity, 0)
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed left-0 right-0 z-40 transition-all duration-500 ${
        scrolled ? "top-3 px-4 md:px-10" : "top-0 px-0"
      }`}
    >
      <nav
        aria-label="Storefront navigation"
        style={
          scrolled
            ? {
                clipPath:
                  "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px), 0 16px)",
              }
            : undefined
        }
        className={`flex w-full items-center justify-between px-6 transition-all duration-500 md:px-12 ${
          scrolled
            ? "border border-antique-gold/40 bg-obsidian/92 py-2.5 shadow-[0_14px_45px_rgba(0,0,0,0.8)] backdrop-blur-lg"
            : "border-b border-antique-gold/15 bg-gradient-to-b from-obsidian/85 to-transparent py-4 backdrop-blur-sm"
        }`}
      >
        <Link href="/" className="group flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-antique-gold/70 bg-obsidian font-harry text-lg text-candlelight shadow-[0_0_15px_rgba(242,187,104,0.25)] transition-transform duration-500 group-hover:rotate-45"
          >
            ✦
          </span>
          <span className="font-harry text-2xl tracking-wider text-antique-gold transition-colors group-hover:text-candlelight sm:text-3xl">
            The Forbidden Brew
          </span>
        </Link>

        <ul className="hidden items-center gap-2 text-[11px] tracking-[0.2em] uppercase lg:flex">
          {NAV_LINKS.map((item, idx) => {
            const active = pathname === item.href;
            return (
              <li key={item.href} className="flex items-center gap-2">
                {idx > 0 && (
                  <span aria-hidden="true" className="text-[8px] text-antique-gold/35">
                    ✦
                  </span>
                )}
                <Link
                  href={item.href}
                  className={`group relative px-2.5 py-1.5 transition-all duration-300 hover:-translate-y-0.5 ${
                    active
                      ? "text-candlelight"
                      : "text-parchment/80 hover:text-antique-gold"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-0 left-1/2 h-[2px] -translate-x-1/2 bg-gradient-to-r from-transparent via-candlelight to-transparent transition-all duration-300 ${
                      active ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2.5">
          <Link
            href="/cart"
            className="btn-enchanted border border-antique-gold/45 bg-obsidian/80 px-4 py-1.5 text-[11px] tracking-[0.18em] text-parchment uppercase"
          >
            <span className="btn-label">Trunk ({cartCount})</span>
          </Link>

          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={!isAudioMuted}
            aria-label={isAudioMuted ? "Unmute ambient audio" : "Mute ambient audio"}
            className="btn-enchanted border border-antique-gold/40 bg-midnight-forest/80 px-4 py-1.5 text-[11px] tracking-[0.18em] text-antique-gold uppercase"
          >
            <span className="btn-label">{isAudioMuted ? "Nox" : "Lumos"}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="btn-enchanted border border-antique-gold/40 px-3.5 py-1.5 text-[11px] tracking-widest text-parchment uppercase lg:hidden"
          >
            {mobileOpen ? "Close" : "Menu"}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="mt-2 border border-antique-gold/30 bg-obsidian/95 px-6 py-6 backdrop-blur-md lg:hidden">
          <ul className="flex flex-col gap-4 text-sm tracking-[0.2em] uppercase">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block text-parchment/85 transition-colors hover:text-candlelight"
                >
                  ✦ {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
