"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { useCartStore } from "@/stores/useCartStore";

const TABLE_KEY = "tfb_table";
const MAX_TABLE = 24;

const REQUESTS = [
  { id: "elf", label: "Call a House-Elf", done: "A house-elf is on the way." },
  { id: "refill", label: "Refill the Goblet", done: "A refill is being conjured." },
  { id: "bill", label: "Request the Bill", done: "Your bill is being prepared." },
];

const STAGES = [
  { label: "Received", note: "The kitchen has your order." },
  { label: "Brewing", note: "Cauldrons are bubbling." },
  { label: "Snitch en route", note: "A Golden Snitch is carrying it to you." },
  { label: "Served", note: "Enjoy every sip and bite." },
];

interface OrderLine {
  id: string;
  name: string;
  quantity: number;
  price: number;
}
interface Order {
  ref: string;
  lines: OrderLine[];
  total: number;
  stage: number;
}

const money = (n: number) => `$${n.toFixed(2)}`;
const validTable = (v: string) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= MAX_TABLE;
};

function SnitchDot() {
  return (
    <svg viewBox="0 0 28 18" className="h-5 w-8" fill="none" aria-hidden="true">
      <path d="M11 9C7 4 3 3 1 5c3 3 6 4 10 5z" fill="#fff3cf" fillOpacity="0.85" />
      <path d="M17 9c4-5 8-6 10-4-3 3-6 4-10 5z" fill="#fff3cf" fillOpacity="0.85" />
      <circle cx="14" cy="9" r="3.6" fill="#f2bb68" stroke="#fff3cf" strokeWidth="0.5" />
    </svg>
  );
}

export default function DineInPage() {
  const [tableInput, setTableInput] = useState("");
  const [table, setTable] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [requested, setRequested] = useState<Record<string, boolean>>({});
  const [announce, setAnnounce] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  const cartItems = useCartStore((s) => s.items);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Resume a session or accept a QR link like /dine-in?table=9
  useEffect(() => {
    let found: string | null = null;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("table");
      if (fromUrl && validTable(fromUrl)) found = String(Number(fromUrl));
      else {
        const saved = sessionStorage.getItem(TABLE_KEY);
        if (saved && validTable(saved)) found = saved;
      }
      if (found) sessionStorage.setItem(TABLE_KEY, found);
    } catch {
      /* private mode */
    }
    if (found) queueMicrotask(() => setTable(found));
    const current = timers.current;
    return () => Object.values(current).forEach(clearTimeout);
  }, []);

  // Mock kitchen: advance the order every few seconds
  useEffect(() => {
    if (!order || order.stage >= STAGES.length - 1) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(
      () => setOrder((o) => (o ? { ...o, stage: o.stage + 1 } : o)),
      reduced ? 2000 : 4200
    );
    return () => clearTimeout(t);
  }, [order]);

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    const v = tableInput.trim();
    if (!validTable(v)) {
      setError(`Enter a table number between 1 and ${MAX_TABLE}.`);
      return;
    }
    const n = String(Number(v));
    setError("");
    setTable(n);
    try {
      sessionStorage.setItem(TABLE_KEY, n);
    } catch {
      /* private mode */
    }
  };

  const endSession = () => {
    setTable(null);
    setOrder(null);
    setRequested({});
    setTableInput("");
    try {
      sessionStorage.removeItem(TABLE_KEY);
    } catch {
      /* private mode */
    }
  };

  const request = (id: string, message: string) => {
    setRequested((r) => ({ ...r, [id]: true }));
    setAnnounce(message);
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => {
      setRequested((r) => {
        const n = { ...r };
        delete n[id];
        return n;
      });
    }, 25000);
  };

  const lines: OrderLine[] = cartItems.map((i) => ({
    id: i.id,
    name: i.name,
    quantity: i.quantity,
    price: i.price,
  }));
  const cartTotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);

  const sendOrder = () =>
    setOrder({
      ref: `ORD-${1000 + ((Number(table ?? 1) * 137 + lines.length * 53) % 9000)}`,
      lines,
      total: cartTotal,
      stage: 0,
    });

  return (
    <section className="mx-auto max-w-3xl space-y-8 px-6 py-16">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">Table Service</p>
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

      {!table ? (
        <form
          onSubmit={start}
          noValidate
          className="space-y-5 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-8"
        >
          <p className="font-serif text-lg text-parchment/80">
            Scan the QR on your table, or enter its number to begin a preview dine-in session.
          </p>
          <div className="flex flex-wrap items-start gap-3">
            <div className="space-y-1.5">
              <label htmlFor="table-no" className="sr-only">Table number</label>
              <input
                id="table-no"
                inputMode="numeric"
                value={tableInput}
                onChange={(e) => setTableInput(e.target.value)}
                placeholder={`Table # (1-${MAX_TABLE})`}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "table-err" : undefined}
                className={`rounded-lg border bg-obsidian/70 px-4 py-2.5 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none ${error ? "border-red-400/70" : "border-antique-gold/30"}`}
              />
              {error && <p id="table-err" className="text-sm text-red-300">{error}</p>}
            </div>
            <button
              type="submit"
              className="rounded-full border border-antique-gold bg-antique-gold px-6 py-2.5 text-xs tracking-[0.16em] text-obsidian uppercase hover:opacity-90"
            >
              Start Session
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-candlelight/40 bg-midnight-forest/70 px-6 py-5">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 animate-pulse rounded-full bg-candlelight shadow-[0_0_10px_3px_rgba(242,187,104,0.7)] motion-reduce:animate-none"
              />
              <div>
                <p className="text-[10px] tracking-[0.26em] text-antique-gold uppercase">Session active</p>
                <p className="font-display text-2xl text-parchment">Table {table}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/menu"
                className="rounded-full border border-antique-gold/50 px-5 py-2 text-xs tracking-[0.16em] text-antique-gold uppercase hover:bg-antique-gold hover:text-obsidian"
              >
                Browse Menu
              </Link>
              <button
                type="button"
                onClick={endSession}
                className="text-xs tracking-[0.16em] text-parchment/50 uppercase hover:text-candlelight"
              >
                End session
              </button>
            </div>
          </div>

          {/* Service requests */}
          <div className="space-y-3 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-6">
            <p className="text-[10px] tracking-[0.26em] text-antique-gold uppercase">At your service</p>
            <div className="flex flex-wrap gap-3">
              {REQUESTS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={requested[r.id]}
                  onClick={() => request(r.id, r.done)}
                  className="rounded-full border border-antique-gold/40 px-5 py-2 text-xs tracking-[0.14em] text-parchment uppercase transition-colors hover:border-antique-gold hover:text-candlelight disabled:border-candlelight/40 disabled:text-candlelight"
                >
                  {requested[r.id] ? "Requested ✓" : r.label}
                </button>
              ))}
            </div>
            <p role="status" className="min-h-5 font-serif text-sm text-parchment/70">{announce}</p>
          </div>

          {/* Order */}
          {!order ? (
            <div className="space-y-4 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-6">
              <p className="text-[10px] tracking-[0.26em] text-antique-gold uppercase">Your order</p>
              {lines.length === 0 ? (
                <p className="font-serif text-lg text-parchment/70">
                  Your Trunk is empty.{" "}
                  <Link href="/menu" className="text-candlelight underline underline-offset-4">
                    Choose something from the menu
                  </Link>{" "}
                  and it will appear here.
                </p>
              ) : (
                <>
                  <ul className="divide-y divide-antique-gold/10">
                    {lines.map((l) => (
                      <li key={l.id} className="flex items-baseline justify-between gap-4 py-2.5 font-serif text-lg text-parchment">
                        <span>
                          <span className="mr-2 text-sm text-antique-gold tabular-nums">{l.quantity}×</span>
                          {l.name}
                        </span>
                        <span className="text-sm text-parchment/70 tabular-nums">{money(l.price * l.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-antique-gold/20 pt-4">
                    <span className="font-display text-2xl text-antique-gold tabular-nums">{money(cartTotal)}</span>
                    <button
                      type="button"
                      onClick={sendOrder}
                      className="rounded-full border border-antique-gold bg-antique-gold px-6 py-2.5 text-xs tracking-[0.16em] text-obsidian uppercase hover:opacity-90"
                    >
                      Send to the Kitchen
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-6 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="text-[10px] tracking-[0.26em] text-antique-gold uppercase">
                  Order {order.ref} · Table {table}
                </p>
                <p className="font-sans text-sm text-parchment/60 tabular-nums">{money(order.total)}</p>
              </div>

              <div className="relative px-4 pt-6 pb-2">
                <div aria-hidden="true" className="absolute top-[3.1rem] right-8 left-8 h-px bg-antique-gold/20">
                  <span
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-antique-gold/50 to-candlelight transition-[width] duration-1000 ease-out motion-reduce:transition-none"
                    style={{ width: `${(order.stage / (STAGES.length - 1)) * 100}%` }}
                  />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute top-2 transition-[left] duration-1000 ease-out motion-reduce:transition-none"
                  style={{
                    left: `calc(2rem + (100% - 4rem) * ${order.stage / (STAGES.length - 1)})`,
                    transform: "translateX(-50%)",
                  }}
                >
                  <SnitchDot />
                </div>
                <ol className="relative flex justify-between pt-8">
                  {STAGES.map((s, i) => (
                    <li
                      key={s.label}
                      aria-current={i === order.stage ? "step" : undefined}
                      className="flex w-20 flex-col items-center gap-2 text-center"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rotate-45 border transition-colors ${i <= order.stage
                            ? "border-candlelight bg-candlelight shadow-[0_0_8px_2px_rgba(242,187,104,0.7)]"
                            : "border-antique-gold/40 bg-obsidian"
                          }`}
                      />
                      <span className={`text-[10px] tracking-[0.12em] uppercase ${i <= order.stage ? "text-candlelight" : "text-parchment/45"}`}>
                        {s.label}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <p role="status" className="text-center font-serif text-lg text-parchment/80">
                {STAGES[order.stage].note}
              </p>

              <ul className="space-y-1 border-t border-antique-gold/15 pt-4 font-serif text-parchment/70">
                {order.lines.map((l) => (
                  <li key={l.id}>
                    <span className="mr-2 text-antique-gold tabular-nums">{l.quantity}×</span>
                    {l.name}
                  </li>
                ))}
              </ul>

              {order.stage === STAGES.length - 1 && (
                <button
                  type="button"
                  onClick={() => setOrder(null)}
                  className="rounded-full border border-antique-gold/40 px-5 py-2 text-xs tracking-[0.16em] text-antique-gold uppercase hover:bg-antique-gold hover:text-obsidian"
                >
                  Order something else
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}