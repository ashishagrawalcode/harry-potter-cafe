"use client";

import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { MagicalButton } from "@/components/ui/MagicalButton";
import { SpatialCard } from "@/components/ui/SpatialCard";
import { useCartStore } from "@/stores/useCartStore";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const clearCart = useCartStore((s) => s.clearCart);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <section className="grid w-full items-start gap-12 px-6 py-16 md:px-14 lg:grid-cols-12 lg:px-20">
      <div className="space-y-8 lg:col-span-7">
        <div className="space-y-2">
          <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
            Enchanted Trunk
          </p>
          <EnchantedHeading
            text="Your Order Trunk"
            as="h1"
            trigger="mount"
            className="font-harry text-5xl text-parchment sm:text-6xl"
          />
        </div>

        {items.length === 0 ? (
          <SpatialCard className="space-y-5 p-10 text-center">
            <p className="font-serif text-lg text-parchment/75">
              Your enchanted trunk is currently empty.
            </p>
            <MagicalButton href="/menu" variant="primary">
              Browse the Menu
            </MagicalButton>
          </SpatialCard>
        ) : (
          <div className="space-y-6">
            <ul className="card-enchanted divide-y divide-antique-gold/15 px-6">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-5"
                >
                  <div>
                    <p className="font-display text-lg text-parchment">
                      {item.name}
                    </p>
                    <p className="text-xs text-antique-gold">
                      ${item.price.toFixed(2)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="h-8 w-8 border border-antique-gold/40 text-parchment hover:border-antique-gold"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="h-8 w-8 border border-antique-gold/40 text-parchment hover:border-antique-gold"
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <SpatialCard className="flex items-center justify-between p-6">
              <div>
                <p className="text-xs tracking-[0.2em] text-muted uppercase">
                  Mock Subtotal
                </p>
                <p className="font-display text-2xl text-antique-gold">
                  ${subtotal.toFixed(2)}
                </p>
              </div>
              <MagicalButton onClick={clearCart} variant="outline">
                Clear Trunk
              </MagicalButton>
            </SpatialCard>
          </div>
        )}
      </div>

      <SpatialCard className="p-6 lg:col-span-5">
        <LazySceneVideo
          src="/assets/videos/secrets/enchanted-trunk.mp4"
          poster="/assets/images/posters/secrets-poster.webp"
          label="Enchanted Trunk"
        />
      </SpatialCard>
    </section>
  );
}
