"use client";

import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { useCartStore } from "@/stores/useCartStore";

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const clearCart = useCartStore((s) => s.clearCart);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <section className="mx-auto max-w-4xl space-y-8 px-6 py-16">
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
        <div className="card-enchanted space-y-4 p-10 text-center">
          <p className="font-serif text-lg text-parchment/75">
            Your enchanted trunk is currently empty.
          </p>
          <Link
            href="/menu"
            className="inline-block rounded-full bg-antique-gold px-6 py-2.5 text-xs font-semibold tracking-[0.18em] text-obsidian uppercase"
          >
            Browse the Menu
          </Link>
        </div>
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
                    className="h-8 w-8 rounded-full border border-antique-gold/40 text-parchment hover:border-antique-gold"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 1)}
                    className="h-8 w-8 rounded-full border border-antique-gold/40 text-parchment hover:border-antique-gold"
                  >
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between rounded-xl border border-antique-gold/25 bg-obsidian/80 p-6">
            <div>
              <p className="text-xs tracking-[0.2em] text-muted uppercase">
                Mock Subtotal
              </p>
              <p className="font-display text-2xl text-antique-gold">
                ${subtotal.toFixed(2)}
              </p>
            </div>
            <button
              type="button"
              onClick={clearCart}
              className="rounded-full border border-burgundy/70 px-5 py-2 text-xs tracking-[0.18em] text-parchment uppercase hover:bg-burgundy/40"
            >
              Clear Trunk
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
