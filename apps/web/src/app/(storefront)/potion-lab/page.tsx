"use client";

import { useState } from "react";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { useCartStore } from "@/stores/useCartStore";

const INGREDIENTS = [
  { id: "starlight", name: "Starlight Essence", color: "#c4a264", price: 2.5 },
  { id: "emerald-mint", name: "Emerald Mint", color: "#234b36", price: 1.75 },
  { id: "phoenix-ash", name: "Phoenix Cinnamon", color: "#f2bb68", price: 2.25 },
  { id: "crimson-berry", name: "Burgundy Berry", color: "#702a38", price: 2.0 },
];

export default function PotionLabPage() {
  const [selected, setSelected] = useState<string[]>(["starlight"]);
  const addItem = useCartStore((s) => s.addItem);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const activeItems = INGREDIENTS.filter((i) => selected.includes(i.id));
  const primaryColor = activeItems[0]?.color ?? "#234b36";
  const total = 8.0 + activeItems.reduce((s, i) => s + i.price, 0);

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
      <div className="space-y-6">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          Custom Alchemy
        </p>
        <EnchantedHeading
          text="The Potion Laboratory"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
        <p className="font-serif text-lg text-parchment/75">
          Select botanicals and essences to customize your elixir.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          {INGREDIENTS.map((ing) => {
            const isOn = selected.includes(ing.id);
            return (
              <button
                key={ing.id}
                type="button"
                onClick={() => toggle(ing.id)}
                className={`flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                  isOn
                    ? "border-antique-gold bg-antique-gold/15"
                    : "border-antique-gold/20 bg-midnight-forest/60 hover:border-antique-gold/50"
                }`}
              >
                <span className="font-display text-sm text-parchment">
                  {ing.name}
                </span>
                <span className="text-xs text-antique-gold">
                  +${ing.price.toFixed(2)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-4">
          <span className="font-display text-2xl text-antique-gold">
            ${total.toFixed(2)}
          </span>
          <MagicalButton
            onClick={() =>
              addItem({
                id: `custom-potion-${selected.sort().join("-") || "base"}`,
                name: `Custom Potion (${activeItems.length} essences)`,
                price: total,
              })
            }
          >
            Bottle &amp; Add to Trunk
          </MagicalButton>
        </div>
      </div>

      <div className="space-y-6">
        <LazySceneVideo
          src="/assets/videos/potions/laboratory-entrance.mp4"
          poster="/assets/images/posters/potion-poster.webp"
          label="Potion Master's Laboratory"
        />
        <div className="flex flex-col items-center justify-center rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-8">
          <div
            className="h-36 w-24 rounded-b-full rounded-t-xl border-2 border-antique-gold/60 shadow-2xl transition-colors duration-500"
            style={{
              background: `radial-gradient(circle at 35% 35%, ${primaryColor}, #080c0a)`,
            }}
          />
          <p className="mt-4 text-xs tracking-[0.22em] text-antique-gold uppercase">
            {activeItems.length} Essence{activeItems.length === 1 ? "" : "s"} Infused
          </p>
        </div>
      </div>
    </section>
  );
}
