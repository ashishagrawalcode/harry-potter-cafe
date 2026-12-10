"use client";

import { useState } from "react";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { useCartStore } from "@/stores/useCartStore";

const CATEGORIES = ["All", "Elixirs", "Feast", "Desserts"] as const;

const MOCK_MENU = [
  {
    id: "butterbeer-elixir",
    name: "The Forbidden Butterbeer",
    category: "Elixirs",
    price: 9.5,
    description: "Warm butterscotch, toasted cinnamon, and velvety ivory foam.",
  },
  {
    id: "phoenix-latte",
    name: "Phoenix Ember Latte",
    category: "Elixirs",
    price: 7.75,
    description: "Dark-roast espresso infused with smoked cardamom and gold dust.",
  },
  {
    id: "great-hall-burger",
    name: "Great Hall Wagyu Burger",
    category: "Feast",
    price: 18.5,
    description: "Chargrilled wagyu, aged cheddar, caramelized shallots, brioche.",
  },
  {
    id: "pumpkin-pasty",
    name: "Spiced Pumpkin Pasty",
    category: "Feast",
    price: 8.25,
    description: "Flaky golden pastry filled with roasted spiced pumpkin.",
  },
  {
    id: "cauldron-cake",
    name: "Molten Cauldron Cake",
    category: "Desserts",
    price: 11.0,
    description: "70% dark Belgian chocolate with warm salted caramel core.",
  },
];

export default function MenuPage() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const addItem = useCartStore((s) => s.addItem);

  const filtered = MOCK_MENU.filter((item) => {
    const matchesCat = category === "All" || item.category === category;
    const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <section className="w-full space-y-10 px-6 py-16 md:px-14 lg:px-20">
      <div className="space-y-3">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          The Book of Brews
        </p>
        <EnchantedHeading
          text="Curated Elixirs & Feast"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      <LazySceneVideo
        src="/assets/videos/food/butterbeer-showcase.mp4"
        poster="/assets/images/posters/feast-poster.webp"
        label="Signature Butterbeer and Enchanted Feast"
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-antique-gold/20 pb-6">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs tracking-[0.18em] uppercase transition-colors ${
                category === cat
                  ? "bg-antique-gold text-obsidian"
                  : "border border-antique-gold/30 text-parchment/80 hover:border-antique-gold"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search elixirs & dishes..."
          aria-label="Search menu"
          className="w-full rounded-full border border-antique-gold/30 bg-obsidian/70 px-4 py-2 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none sm:w-64"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="card-enchanted flex flex-col justify-between gap-4 p-6"
          >
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl text-parchment">
                  {item.name}
                </h2>
                <span className="font-sans text-sm font-semibold text-antique-gold">
                  ${item.price.toFixed(2)}
                </span>
              </div>
              <p className="font-serif text-base text-parchment/75">
                {item.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                addItem({ id: item.id, name: item.name, price: item.price })
              }
              className="self-start rounded-full border border-antique-gold/50 px-5 py-2 text-xs tracking-[0.18em] text-antique-gold uppercase transition-colors hover:bg-antique-gold hover:text-obsidian"
            >
              Add to Trunk
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
