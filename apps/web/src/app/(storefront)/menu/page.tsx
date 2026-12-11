"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { useCartStore } from "@/stores/useCartStore";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type Category = "Elixirs" | "Feast" | "Desserts";
type House = "Gryffindor" | "Slytherin" | "Ravenclaw" | "Hufflepuff";
type Diet = "Vegetarian" | "Vegan" | "Gluten-free";
type Sort = "featured" | "price-asc" | "price-desc" | "name" | "potency";

interface MenuItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  description: string;
  house: House;
  /** Enchantment strength, 1-5 */
  potency: 1 | 2 | 3 | 4 | 5;
  prepMinutes: number;
  tags: Diet[];
  effect: string;
  notes: string[];
  ingredients: string[];
  allergens: string[];
  signature?: boolean;
  popular?: boolean;
}

const CATEGORIES = ["All", "Elixirs", "Feast", "Desserts"] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

const CATEGORY_META: Record<Category, { eyebrow: string; blurb: string }> = {
  Elixirs: { eyebrow: "Potions & Sips", blurb: "Brewed to order, poured with ceremony." },
  Feast: { eyebrow: "From the Great Hall", blurb: "Hearty plates worthy of a long oak table." },
  Desserts: { eyebrow: "Sweet Charms", blurb: "Small spells to end the evening." },
};

const HOUSES: Record<House, { color: string }> = {
  Gryffindor: { color: "#c8372d" },
  Slytherin: { color: "#2f9a5c" },
  Ravenclaw: { color: "#4f7bd8" },
  Hufflepuff: { color: "#e0a526" },
};

const DIETS: Diet[] = ["Vegetarian", "Vegan", "Gluten-free"];
const POTENCY_LABEL = ["Gentle", "Warming", "Spirited", "Potent", "Fiery"];

const MENU: MenuItem[] = [
  {
    id: "butterbeer-elixir",
    name: "The Forbidden Butterbeer",
    category: "Elixirs",
    price: 9.5,
    description: "Warm butterscotch, toasted cinnamon, and velvety ivory foam.",
    house: "Hufflepuff",
    potency: 2,
    prepMinutes: 4,
    tags: ["Vegetarian"],
    effect: "Warms the bones and softens a hard day.",
    notes: ["Butterscotch", "Cinnamon", "Cream foam"],
    ingredients: ["Butterscotch", "Toasted cinnamon", "Vanilla cream foam", "Whole milk"],
    allergens: ["Dairy"],
    signature: true,
    popular: true,
  },
  {
    id: "phoenix-latte",
    name: "Phoenix Ember Latte",
    category: "Elixirs",
    price: 7.75,
    description: "Dark-roast espresso infused with smoked cardamom and gold dust.",
    house: "Gryffindor",
    potency: 4,
    prepMinutes: 5,
    tags: ["Vegan", "Vegetarian", "Gluten-free"],
    effect: "Rekindles you from the ashes of a long morning.",
    notes: ["Smoked cardamom", "Dark roast", "Gold dust"],
    ingredients: ["Dark-roast espresso", "Smoked cardamom", "Almond milk", "Edible gold dust"],
    allergens: ["Tree nuts"],
  },
  {
    id: "polyjuice-matcha",
    name: "Polyjuice Matcha",
    category: "Elixirs",
    price: 8.5,
    description: "Ceremonial matcha over butterfly-pea ice that shifts from emerald to violet.",
    house: "Slytherin",
    potency: 3,
    prepMinutes: 5,
    tags: ["Vegan", "Vegetarian", "Gluten-free"],
    effect: "Changes colour as you drink. The transformation is entirely visual.",
    notes: ["Ceremonial matcha", "Citrus", "Colour-change"],
    ingredients: ["Ceremonial matcha", "Butterfly-pea flower", "Citrus", "Coconut milk"],
    allergens: ["Coconut"],
  },
  {
    id: "liquid-luck-spritz",
    name: "Liquid Luck Spritz",
    category: "Elixirs",
    price: 8.0,
    description: "Sparkling golden citrus and elderflower, finished with edible shimmer.",
    house: "Ravenclaw",
    potency: 2,
    prepMinutes: 3,
    tags: ["Vegan", "Vegetarian", "Gluten-free"],
    effect: "Everything you attempt goes slightly better. Results may vary.",
    notes: ["Elderflower", "Golden citrus", "Sparkling"],
    ingredients: ["Sparkling water", "Elderflower", "Yuzu", "Edible shimmer"],
    allergens: ["None declared"],
  },
  {
    id: "moonlit-cocoa",
    name: "Moonlit Hot Cocoa",
    category: "Elixirs",
    price: 7.25,
    description: "Silky dark cocoa with lavender, vanilla and a floating marshmallow moon.",
    house: "Ravenclaw",
    potency: 1,
    prepMinutes: 5,
    tags: ["Vegetarian"],
    effect: "Quiets a restless mind before the owls come.",
    notes: ["Dark cocoa", "Lavender", "Vanilla"],
    ingredients: ["Dark cocoa", "Culinary lavender", "Vanilla", "Whole milk", "Marshmallow"],
    allergens: ["Dairy"],
  },
  {
    id: "great-hall-burger",
    name: "Great Hall Wagyu Burger",
    category: "Feast",
    price: 18.5,
    description: "Chargrilled wagyu, aged cheddar, caramelized shallots, brioche.",
    house: "Gryffindor",
    potency: 3,
    prepMinutes: 14,
    tags: [],
    effect: "Feeds a whole table's worth of courage.",
    notes: ["Chargrilled", "Aged cheddar", "Brioche"],
    ingredients: ["Wagyu beef", "Aged cheddar", "Caramelized shallots", "Brioche bun"],
    allergens: ["Gluten", "Dairy", "Egg"],
    popular: true,
  },
  {
    id: "pumpkin-pasty",
    name: "Spiced Pumpkin Pasty",
    category: "Feast",
    price: 8.25,
    description: "Flaky golden pastry filled with roasted spiced pumpkin.",
    house: "Hufflepuff",
    potency: 2,
    prepMinutes: 9,
    tags: ["Vegetarian"],
    effect: "A pocket-sized hearth for cold corridors.",
    notes: ["Roasted pumpkin", "Warm spice", "Flaky pastry"],
    ingredients: ["Roasted pumpkin", "Warm spices", "Butter pastry"],
    allergens: ["Gluten", "Dairy"],
  },
  {
    id: "sorting-hat-stew",
    name: "Sorting Hat Stew",
    category: "Feast",
    price: 15.0,
    description: "Slow-braised root vegetables and barley, served in a crisp sourdough hat.",
    house: "Hufflepuff",
    potency: 2,
    prepMinutes: 11,
    tags: ["Vegan", "Vegetarian"],
    effect: "Sorts out your hunger once and for all.",
    notes: ["Root vegetables", "Barley", "Sourdough bowl"],
    ingredients: ["Root vegetables", "Pearl barley", "Herb broth", "Sourdough"],
    allergens: ["Gluten"],
  },
  {
    id: "owl-post-sliders",
    name: "Owl Post Sliders",
    category: "Feast",
    price: 13.5,
    description: "Three smoked-chicken sliders with sage aioli, tucked into a parchment parcel.",
    house: "Ravenclaw",
    potency: 3,
    prepMinutes: 10,
    tags: [],
    effect: "Delivered fast, devoured faster.",
    notes: ["Smoked chicken", "Sage aioli", "Soft buns"],
    ingredients: ["Smoked chicken", "Sage aioli", "Slider buns", "Pickled shallot"],
    allergens: ["Gluten", "Egg"],
  },
  {
    id: "cauldron-cake",
    name: "Molten Cauldron Cake",
    category: "Desserts",
    price: 11.0,
    description: "70% dark Belgian chocolate with warm salted caramel core.",
    house: "Slytherin",
    potency: 5,
    prepMinutes: 12,
    tags: ["Vegetarian"],
    effect: "Gives way to a molten secret.",
    notes: ["70% dark chocolate", "Salted caramel", "Warm centre"],
    ingredients: ["70% dark Belgian chocolate", "Salted caramel", "Butter", "Eggs"],
    allergens: ["Dairy", "Egg", "Gluten"],
    popular: true,
  },
  {
    id: "treacle-tart",
    name: "Golden Treacle Tart",
    category: "Desserts",
    price: 9.5,
    description: "Golden syrup tart with a lemon-zest crumb and clotted cream.",
    house: "Gryffindor",
    potency: 2,
    prepMinutes: 6,
    tags: ["Vegetarian"],
    effect: "Tastes like a favourite memory.",
    notes: ["Golden syrup", "Lemon zest", "Clotted cream"],
    ingredients: ["Golden syrup", "Lemon zest", "Shortcrust", "Clotted cream"],
    allergens: ["Gluten", "Dairy", "Egg"],
  },
  {
    id: "chocolate-frog-parfait",
    name: "Chocolate Frog Parfait",
    category: "Desserts",
    price: 10.5,
    description: "Dark chocolate mousse, salted hazelnut crunch and a frog that tries very hard to jump.",
    house: "Slytherin",
    potency: 3,
    prepMinutes: 5,
    tags: ["Vegetarian", "Gluten-free"],
    effect: "Do not leave it unattended.",
    notes: ["Chocolate mousse", "Hazelnut crunch", "Salted"],
    ingredients: ["Dark chocolate mousse", "Hazelnut praline", "Sea salt", "Cream"],
    allergens: ["Tree nuts", "Dairy"],
  },
  {
    id: "hearthside-rock-cakes",
    name: "Hearthside Rock Cakes",
    category: "Desserts",
    price: 6.5,
    description: "Rustic fruit scones, honest and sturdy, best dunked in something hot.",
    house: "Hufflepuff",
    potency: 1,
    prepMinutes: 4,
    tags: ["Vegetarian"],
    effect: "Surprisingly soft for something with that name.",
    notes: ["Currants", "Warm spice", "Rustic"],
    ingredients: ["Flour", "Currants", "Butter", "Mixed spice"],
    allergens: ["Gluten", "Dairy", "Egg"],
  },
];

const SIGNATURE = MENU.find((i) => i.signature)!;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const chamfer = (c: number) =>
  `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`;

const money = (n: number) => `$${n.toFixed(2)}`;

/** Show the most specific diet tags only (Vegan implies Vegetarian). */
const displayTags = (tags: Diet[]) =>
  tags.includes("Vegan") ? tags.filter((t) => t !== "Vegetarian") : tags;

function matches(item: MenuItem, category: CategoryFilter, q: string, diets: Diet[]) {
  if (category !== "All" && item.category !== category) return false;
  if (diets.length && !diets.every((d) => item.tags.includes(d))) return false;
  if (q) {
    const hay = [
      item.name,
      item.description,
      item.effect,
      item.house,
      ...item.notes,
      ...item.ingredients,
    ]
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

/** A golden orb arcs from `from` into the navbar's Trunk link, then calls onLand. */
function flyToTrunk(from: HTMLElement, onLand: () => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = document.querySelector<HTMLElement>('a[href="/cart"]');
  if (reduced || !target) {
    onLand();
    return;
  }
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const sx = a.left + a.width / 2;
  const sy = a.top + a.height / 2;
  const ex = b.left + b.width / 2;
  const ey = Math.max(24, b.top + b.height / 2);

  const orb = document.createElement("div");
  orb.setAttribute("aria-hidden", "true");
  Object.assign(orb.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: "14px",
    height: "14px",
    marginLeft: "-7px",
    marginTop: "-7px",
    borderRadius: "9999px",
    background: "radial-gradient(circle,#fff3cf 0%,#f2bb68 55%,rgba(242,187,104,0) 74%)",
    boxShadow: "0 0 16px 6px rgba(242,187,104,.65)",
    pointerEvents: "none",
    zIndex: "60",
  });
  document.body.appendChild(orb);

  const mx = (sx + ex) / 2;
  const my = Math.max(10, Math.min(sy, ey) - 140);
  const anim = orb.animate(
    [
      { transform: `translate(${sx}px, ${sy}px) scale(1)`, opacity: 1 },
      { transform: `translate(${mx}px, ${my}px) scale(1.5)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${ex}px, ${ey}px) scale(0.4)`, opacity: 0.9 },
    ],
    { duration: 720, easing: "cubic-bezier(0.45, 0.05, 0.3, 1)", fill: "forwards" }
  );
  const done = () => {
    orb.remove();
    onLand();
  };
  anim.onfinish = done;
  anim.oncancel = done;
}

/* ------------------------------------------------------------------ */
/* Small visual pieces                                                 */
/* ------------------------------------------------------------------ */

function SigilIcon({ category, className }: { category: Category; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {category === "Elixirs" && (
        <>
          <path d="M8 4h16v6c0 6-3.5 9-8 9s-8-3-8-9V4z" />
          <path d="M9 9.5h14" opacity="0.6" />
          <path d="M16 19v6M11 28h10" />
          <path d="M16 12.5l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor" />
        </>
      )}
      {category === "Feast" && (
        <>
          <path d="M4 22a12 12 0 0 1 24 0z" />
          <circle cx="16" cy="8" r="1.8" />
          <path d="M2 25h28" />
          <path d="M9 18a8 8 0 0 1 4-4" opacity="0.6" />
        </>
      )}
      {category === "Desserts" && (
        <>
          <rect x="5" y="18" width="22" height="8" rx="2" />
          <rect x="8" y="12" width="16" height="6" rx="2" />
          <path d="M16 12V7" />
          <path d="M16 2.5c1.2 1.4 1.8 2.3 1.8 3.1a1.8 1.8 0 0 1-3.6 0c0-.8.6-1.7 1.8-3.1z" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

const MOTES = [
  { x: 18, y: 28, d: "0s" },
  { x: 80, y: 22, d: "0.9s" },
  { x: 26, y: 74, d: "1.7s" },
  { x: 72, y: 70, d: "0.4s" },
  { x: 50, y: 12, d: "2.2s" },
];

/** Generated "portrait" for an item: house-coloured aura, orbiting ring, bobbing sigil. */
function Sigil({ item, large = false }: { item: MenuItem; large?: boolean }) {
  const color = HOUSES[item.house].color;
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      style={{
        background: `radial-gradient(circle at 50% 62%, ${color}55 0%, ${color}1f 38%, transparent 72%)`,
      }}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className="menu-orbit absolute aspect-square h-[92%]"
        style={{ color }}
      >
        <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="0.4" strokeDasharray="1.5 3.5" opacity="0.7" />
        <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="0.3" opacity="0.4" />
        <circle cx="50" cy="4" r="1.4" fill="currentColor" />
        <circle cx="96" cy="50" r="1" fill="currentColor" opacity="0.7" />
      </svg>

      {MOTES.map((m, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="menu-twinkle absolute h-1 w-1 rounded-full bg-candlelight"
          style={{ left: `${m.x}%`, top: `${m.y}%`, animationDelay: m.d }}
        />
      ))}

      {/* Parallax wrapper reads --tx/--ty set by the card's pointer handler */}
      <div
        style={{
          transform: "translate3d(var(--tx, 0px), var(--ty, 0px), 0)",
          transition: "transform .3s ease-out",
        }}
      >
        <div className="menu-bob text-antique-gold drop-shadow-[0_0_14px_rgba(242,187,104,0.55)]">
          <SigilIcon category={item.category} className={large ? "h-28 w-28" : "h-16 w-16"} />
        </div>
      </div>
    </div>
  );
}

function Potency({ level }: { level: number }) {
  return (
    <span
      className="inline-flex items-center gap-1.5"
      role="img"
      aria-label={`Enchantment strength ${level} of 5: ${POTENCY_LABEL[level - 1]}`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden="true"
          className={`h-1.5 w-1.5 rotate-45 ${n <= level
            ? "bg-candlelight shadow-[0_0_6px_1px_rgba(242,187,104,0.7)]"
            : "bg-antique-gold/20"
            }`}
        />
      ))}
    </span>
  );
}

function HouseChip({ house }: { house: House }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-antique-gold/20 bg-obsidian/70 px-2.5 py-1 text-[10px] tracking-[0.18em] text-parchment/80 uppercase backdrop-blur-sm">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: HOUSES[house].color, boxShadow: `0 0 8px 1px ${HOUSES[house].color}` }}
      />
      {house}
    </span>
  );
}

function DietTag({ tag }: { tag: Diet }) {
  return (
    <span className="rounded-full border border-antique-gold/25 px-2 py-0.5 text-[10px] tracking-[0.14em] text-antique-gold/90 uppercase">
      {tag}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Menu card                                                           */
/* ------------------------------------------------------------------ */

function MenuCard({
  item,
  inTrunk,
  justAdded,
  onOpen,
  onAdd,
}: {
  item: MenuItem;
  inTrunk: number;
  justAdded: boolean;
  onOpen: (item: MenuItem) => void;
  onAdd: (item: MenuItem, qty: number, from: HTMLElement) => void;
}) {
  const color = HOUSES[item.house].color;

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--tx", `${((0.5 - px) * 14).toFixed(1)}px`);
    el.style.setProperty("--ty", `${((0.5 - py) * 10).toFixed(1)}px`);
  };

  const handleLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    ["--rx", "--ry", "--tx", "--ty"].forEach((p) => el.style.setProperty(p, p.startsWith("--r") ? "0deg" : "0px"));
  };

  return (
    <article
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="menu-card card-enchanted group relative flex h-full flex-col overflow-hidden"
      style={{ "--aura": `${color}55` } as CSSProperties}
    >
      {/* Art */}
      <div className="relative h-40 border-b border-antique-gold/15">
        <Sigil item={item} />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {item.signature && (
            <span className="rounded-full bg-antique-gold px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-obsidian uppercase">
              Signature
            </span>
          )}
          {item.popular && !item.signature && (
            <span className="rounded-full border border-candlelight/60 bg-obsidian/70 px-2.5 py-1 text-[10px] tracking-[0.18em] text-candlelight uppercase backdrop-blur-sm">
              Fan favourite
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <HouseChip house={item.house} />
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl leading-snug text-parchment">
              <button
                type="button"
                onClick={() => onOpen(item)}
                aria-label={`Inspect ${item.name}`}
                className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-antique-gold"
              >
                {item.name}
              </button>
            </h2>
            <span className="font-sans text-sm font-semibold text-antique-gold">
              {money(item.price)}
            </span>
          </div>
          <p className="font-serif text-base text-parchment/75">{item.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-parchment/60">
          <Potency level={item.potency} />
          <span>{POTENCY_LABEL[item.potency - 1]}</span>
          <span aria-hidden="true" className="text-antique-gold/40">
            ✦
          </span>
          <span>{item.prepMinutes} min</span>
        </div>

        {displayTags(item.tags).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {displayTags(item.tags).map((t) => (
              <DietTag key={t} tag={t} />
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={(e) => onAdd(item, 1, e.currentTarget)}
            className={`relative z-10 rounded-full border px-5 py-2 text-xs tracking-[0.18em] uppercase transition-colors ${justAdded
              ? "border-antique-gold bg-antique-gold text-obsidian"
              : "border-antique-gold/50 text-antique-gold hover:bg-antique-gold hover:text-obsidian"
              }`}
          >
            {justAdded ? "Added ✦" : "Add to Trunk"}
          </button>
          {inTrunk > 0 && (
            <span className="text-xs tracking-wide text-candlelight">In Trunk ×{inTrunk}</span>
          )}
        </div>
      </div>

      {/* Glare that follows the pointer */}
      <span
        aria-hidden="true"
        className="menu-glare pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(260px circle at var(--gx, 50%) var(--gy, 0%), rgba(255,236,179,0.13), transparent 60%)",
        }}
      />
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Headliner                                                           */
/* ------------------------------------------------------------------ */

function Headliner({
  item,
  inTrunk,
  justAdded,
  onOpen,
  onAdd,
}: {
  item: MenuItem;
  inTrunk: number;
  justAdded: boolean;
  onOpen: (item: MenuItem) => void;
  onAdd: (item: MenuItem, qty: number, from: HTMLElement) => void;
}) {
  return (
    <section
      aria-label="Signature brew"
      className="menu-rise relative grid overflow-hidden border border-antique-gold/30 bg-obsidian/60 md:grid-cols-[1fr_1.1fr]"
      style={{ clipPath: chamfer(22) }}
    >
      <div className="relative min-h-64 border-b border-antique-gold/15 md:border-r md:border-b-0">
        <Sigil item={item} large />
      </div>

      <div className="space-y-5 p-7 md:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-antique-gold px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-obsidian uppercase">
            Signature of the house
          </span>
          <HouseChip house={item.house} />
        </div>

        <div className="space-y-3">
          <h2 className="font-harry text-4xl tracking-wide text-candlelight sm:text-5xl">
            {item.name}
          </h2>
          <p className="max-w-prose font-serif text-lg text-parchment/80">{item.description}</p>
          <p className="font-serif text-base text-parchment/60 italic">“{item.effect}”</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-parchment/70">
          <Potency level={item.potency} />
          <span>{POTENCY_LABEL[item.potency - 1]}</span>
          <span>{item.prepMinutes} min</span>
          <span className="font-sans text-lg font-semibold text-antique-gold">{money(item.price)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={(e) => onAdd(item, 1, e.currentTarget)}
            className={`rounded-full border px-6 py-2.5 text-xs tracking-[0.18em] uppercase transition-colors ${justAdded
              ? "border-antique-gold bg-antique-gold text-obsidian"
              : "border-antique-gold bg-antique-gold/10 text-antique-gold hover:bg-antique-gold hover:text-obsidian"
              }`}
          >
            {justAdded ? "Added ✦" : "Add to Trunk"}
          </button>
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="rounded-full border border-antique-gold/30 px-6 py-2.5 text-xs tracking-[0.18em] text-parchment/80 uppercase transition-colors hover:border-antique-gold hover:text-candlelight"
          >
            Inspect
          </button>
          {inTrunk > 0 && <span className="text-xs text-candlelight">In Trunk ×{inTrunk}</span>}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Inspect dialog (native <dialog>: focus trap + Esc for free)         */
/* ------------------------------------------------------------------ */

function DialogBody({
  item,
  inTrunk,
  onClose,
  onAdd,
}: {
  item: MenuItem;
  inTrunk: number;
  onClose: () => void;
  onAdd: (item: MenuItem, qty: number, from: HTMLElement) => void;
}) {
  const [qty, setQty] = useState(1);

  return (
    <div
      data-lenis-prevent=""
      className="relative grid max-h-[88vh] overflow-y-auto bg-obsidian md:grid-cols-[0.85fr_1.15fr]"
      style={{ clipPath: chamfer(20) }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close details"
        className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-antique-gold/40 text-parchment/80 transition-colors hover:border-antique-gold hover:text-candlelight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="1.4" fill="none" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>

      <div className="relative min-h-56 border-b border-antique-gold/15 md:border-r md:border-b-0">
        <Sigil item={item} large />
      </div>

      <div className="space-y-5 p-7 md:p-9">
        <div className="space-y-3 pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <HouseChip house={item.house} />
            <span className="text-[10px] tracking-[0.22em] text-antique-gold uppercase">
              {item.category}
            </span>
          </div>
          <h2 className="font-harry text-4xl tracking-wide text-candlelight">{item.name}</h2>
          <p className="font-serif text-lg text-parchment/80">{item.description}</p>
          <p className="font-serif text-base text-parchment/60 italic">“{item.effect}”</p>
        </div>

        <dl className="grid grid-cols-3 gap-4 border-y border-antique-gold/15 py-4 text-sm">
          <div className="space-y-1">
            <dt className="text-[10px] tracking-[0.2em] text-antique-gold/80 uppercase">Strength</dt>
            <dd className="space-y-1 text-parchment/80">
              <Potency level={item.potency} />
              <div className="text-xs text-parchment/60">{POTENCY_LABEL[item.potency - 1]}</div>
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-[10px] tracking-[0.2em] text-antique-gold/80 uppercase">Ready in</dt>
            <dd className="text-parchment/80">{item.prepMinutes} min</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-[10px] tracking-[0.2em] text-antique-gold/80 uppercase">Price</dt>
            <dd className="font-semibold text-antique-gold">{money(item.price)}</dd>
          </div>
        </dl>

        <div className="space-y-3 text-sm">
          <div>
            <h3 className="mb-1.5 text-[10px] tracking-[0.2em] text-antique-gold/80 uppercase">
              Conjured from
            </h3>
            <p className="font-serif text-base text-parchment/75">{item.ingredients.join(" · ")}</p>
          </div>
          <div>
            <h3 className="mb-1.5 text-[10px] tracking-[0.2em] text-antique-gold/80 uppercase">
              Contains
            </h3>
            <p className="font-serif text-base text-parchment/75">{item.allergens.join(", ")}</p>
          </div>
          {displayTags(item.tags).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {displayTags(item.tags).map((t) => (
                <DietTag key={t} tag={t} />
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <div className="inline-flex items-center rounded-full border border-antique-gold/40">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="h-10 w-10 text-lg text-parchment/80 transition-colors hover:text-candlelight disabled:opacity-30"
            >
              −
            </button>
            <output aria-live="polite" className="w-8 text-center text-sm text-parchment">
              {qty}
            </output>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={qty >= 9}
              onClick={() => setQty((q) => Math.min(9, q + 1))}
              className="h-10 w-10 text-lg text-parchment/80 transition-colors hover:text-candlelight disabled:opacity-30"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={(e) => {
              onAdd(item, qty, e.currentTarget);
              onClose();
            }}
            className="rounded-full border border-antique-gold bg-antique-gold px-6 py-2.5 text-xs tracking-[0.18em] text-obsidian uppercase transition-opacity hover:opacity-90"
          >
            Add {qty} to Trunk · {money(item.price * qty)}
          </button>
          {inTrunk > 0 && <span className="text-xs text-candlelight">Already ×{inTrunk}</span>}
        </div>
      </div>
    </div>
  );
}

function ItemDialog({
  item,
  inTrunk,
  onClose,
  onAdd,
}: {
  item: MenuItem | null;
  inTrunk: number;
  onClose: () => void;
  onAdd: (item: MenuItem, qty: number, from: HTMLElement) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (item && !d.open) d.showModal();
    if (!item && d.open) d.close();
  }, [item]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-label={item ? `${item.name} details` : "Item details"}
      className="menu-dialog m-auto w-[min(60rem,calc(100%-2rem))] max-w-none border border-antique-gold/40 bg-transparent p-0 text-parchment backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      style={{ clipPath: chamfer(20) }}
    >
      {item && (
        <DialogBody
          key={item.id}
          item={item}
          inTrunk={inTrunk}
          onClose={() => ref.current?.close()}
          onAdd={onAdd}
        />
      )}
    </dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const MENU_CSS = `
@keyframes menu-rise { from { opacity: 0; transform: translateY(20px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes menu-orbit { to { transform: rotate(360deg); } }
@keyframes menu-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
@keyframes menu-twinkle { 0%, 100% { opacity: .15; transform: scale(.6); } 50% { opacity: 1; transform: scale(1.2); } }

/* "backwards" so the animation never pins transform on the element afterwards */
.menu-rise { animation: menu-rise .65s cubic-bezier(.22,1,.36,1) backwards; }
.menu-orbit { animation: menu-orbit 45s linear infinite; }
.menu-bob { animation: menu-bob 5s ease-in-out infinite; }
.menu-twinkle { animation: menu-twinkle 3s ease-in-out infinite; }

.menu-card {
  transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
  transition: transform .35s cubic-bezier(.22,1,.36,1), box-shadow .35s, border-color .35s;
  will-change: transform;
}
.menu-card:hover {
  border-color: rgba(242,187,104,.55);
  box-shadow: 0 24px 50px -24px rgba(0,0,0,.85), 0 0 46px -14px var(--aura);
}
.menu-glare { opacity: 0; transition: opacity .3s; }
.menu-card:hover .menu-glare { opacity: 1; }

.menu-dialog[open] { animation: menu-rise .4s cubic-bezier(.22,1,.36,1); }
html:has(dialog[open]) { overflow: hidden; }

@media (prefers-reduced-motion: reduce) {
  .menu-rise, .menu-orbit, .menu-bob, .menu-twinkle, .menu-dialog[open] { animation: none; }
  .menu-card { transform: none !important; transition: none; }
}
`;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function MenuPage() {
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [query, setQuery] = useState("");
  const [diets, setDiets] = useState<Diet[]>([]);
  const [sort, setSort] = useState<Sort>("featured");
  const [active, setActive] = useState<MenuItem | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [tabPill, setTabPill] = useState<{ x: number; w: number } | null>(null);

  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);

  const tabsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = query.trim().toLowerCase();

  /* Trunk summary */
  const qtyById = useMemo(() => {
    const m = new Map<string, number>();
    cartItems.forEach((i) => m.set(i.id, (m.get(i.id) ?? 0) + i.quantity));
    return m;
  }, [cartItems]);
  const trunkCount = useMemo(() => {
    let n = 0;
    qtyById.forEach((v) => (n += v));
    return n;
  }, [qtyById]);
  const trunkTotal = useMemo(() => {
    let t = 0;
    qtyById.forEach((qty, id) => {
      t += (MENU.find((m) => m.id === id)?.price ?? 0) * qty;
    });
    return t;
  }, [qtyById]);

  /* Filtering / sorting */
  const counts = useMemo(() => {
    const c: Record<CategoryFilter, number> = { All: 0, Elixirs: 0, Feast: 0, Desserts: 0 };
    MENU.forEach((item) => {
      if (matches(item, "All", q, diets)) {
        c.All++;
        c[item.category]++;
      }
    });
    return c;
  }, [q, diets]);

  const sorted = useMemo(() => {
    const list = MENU.filter((item) => matches(item, category, q, diets));
    switch (sort) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case "potency":
        return list.sort((a, b) => b.potency - a.potency);
      default:
        return list;
    }
  }, [category, q, diets, sort]);

  const defaultView = category === "All" && !q && diets.length === 0 && sort === "featured";
  const grouped = category === "All" && sort === "featured";
  const renderList = defaultView ? sorted.filter((i) => i.id !== SIGNATURE.id) : sorted;

  const sections = useMemo(() => {
    if (!grouped) return [{ key: "flat", title: null as Category | null, items: renderList }];
    return (Object.keys(CATEGORY_META) as Category[])
      .map((c) => ({ key: c, title: c as Category | null, items: renderList.filter((i) => i.category === c) }))
      .filter((s) => s.items.length > 0);
  }, [grouped, renderList]);

  const gridKey = `${category}-${sort}-${diets.join(",")}`;
  const filtersActive = category !== "All" || !!q || diets.length > 0 || sort !== "featured";

  const resetFilters = () => {
    setCategory("All");
    setQuery("");
    setDiets([]);
    setSort("featured");
  };

  /* Sliding tab pill */
  useLayoutEffect(() => {
    const list = tabsRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>(`[data-cat="${category}"]`);
      setTabPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    list.querySelectorAll("button").forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, [category, counts]);

  /* "/" focuses search */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input, textarea, select, dialog, [contenteditable]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(
    () => () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    },
    []
  );

  /* Add to trunk: orb flies first, item lands when it arrives */
  const addToTrunk = useCallback(
    (item: MenuItem, qty: number, from: HTMLElement) => {
      flyToTrunk(from, () => {
        for (let i = 0; i < qty; i++) {
          addItem({ id: item.id, name: item.name, price: item.price });
        }
      });
      setJustAdded(item.id);
      if (addedTimer.current) clearTimeout(addedTimer.current);
      addedTimer.current = setTimeout(() => setJustAdded(null), 1600);
    },
    [addItem]
  );

  const toggleDiet = (d: Diet) =>
    setDiets((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  return (
    <>
      <style>{MENU_CSS}</style>

      <section className="w-full space-y-10 px-6 py-16 md:px-14 lg:px-20">
        {/* Header */}
        <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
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
          <p className="max-w-md font-serif text-base text-parchment/65">
            Every brew is conjured to order. Filter by craft or dietary need, then inspect any
            dish for its effects, ingredients and the house whose temper it suits.
          </p>
        </div>

        <LazySceneVideo
          src="/assets/videos/food/butterbeer-showcase.mp4"
          poster="/assets/images/posters/feast-poster.webp"
          label="Signature Butterbeer and Enchanted Feast"
        />

        {defaultView && (
          <Headliner
            item={SIGNATURE}
            inTrunk={qtyById.get(SIGNATURE.id) ?? 0}
            justAdded={justAdded === SIGNATURE.id}
            onOpen={setActive}
            onAdd={addToTrunk}
          />
        )}

        {/* Sticky filter bar */}
        <div
          className="sticky top-20 z-30 space-y-3 border border-antique-gold/25 bg-obsidian/85 p-3 backdrop-blur-xl md:p-4"
          style={{ clipPath: chamfer(14) }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              ref={tabsRef}
              role="group"
              aria-label="Menu category"
              className="relative flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 h-full rounded-full bg-antique-gold shadow-[0_0_20px_-4px_rgba(242,187,104,0.8)] transition-[transform,width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translateX(${tabPill?.x ?? 0}px)`,
                  width: tabPill?.w ?? 0,
                  opacity: tabPill ? 1 : 0,
                }}
              />
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-cat={cat}
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                  className={`relative z-10 flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-[0.18em] uppercase transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold ${category === cat ? "text-obsidian" : "text-parchment/80 hover:text-candlelight"
                    }`}
                >
                  {cat}
                  <span
                    className={`text-[10px] tabular-nums ${category === cat ? "text-obsidian/70" : "text-antique-gold/70"
                      }`}
                  >
                    {counts[cat]}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <svg
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-antique-gold/70"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.5 13.5L17 17" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brews, spices, houses..."
                aria-label="Search menu"
                className="w-full rounded-full border border-antique-gold/30 bg-obsidian/70 py-2 pr-10 pl-10 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none"
              />
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded border border-antique-gold/30 px-1.5 text-[10px] text-antique-gold/70 md:block"
              >
                /
              </kbd>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dietary filters">
              {DIETS.map((d) => {
                const on = diets.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDiet(d)}
                    className={`rounded-full border px-3 py-1 text-[11px] tracking-[0.14em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold ${on
                      ? "border-candlelight bg-candlelight/15 text-candlelight"
                      : "border-antique-gold/25 text-parchment/70 hover:border-antique-gold/60"
                      }`}
                  >
                    {on ? "✓ " : ""}
                    {d}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2 text-[11px] tracking-[0.14em] text-parchment/60 uppercase">
              Sort
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="rounded-full border border-antique-gold/30 bg-obsidian/70 px-3 py-1.5 text-xs tracking-wide text-parchment normal-case focus:border-antique-gold focus:outline-none"
              >
                <option value="featured">Featured</option>
                <option value="potency">Most potent</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </label>
          </div>
        </div>

        {/* Result line */}
        <div className="flex items-center justify-between gap-4 text-sm text-parchment/60">
          <p role="status" aria-live="polite">
            Showing <span className="text-candlelight">{sorted.length}</span> of {MENU.length}{" "}
            enchantments
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs tracking-[0.18em] text-antique-gold uppercase underline-offset-4 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Results */}
        {sorted.length === 0 ? (
          <div className="menu-rise mx-auto flex max-w-md flex-col items-center gap-4 border border-antique-gold/20 px-8 py-14 text-center">
            <SigilIcon category="Elixirs" className="h-14 w-14 text-antique-gold/60" />
            <h2 className="font-display text-2xl text-parchment">The cauldron is empty</h2>
            <p className="font-serif text-parchment/65">
              No brew answers to that incantation. Loosen a filter or try a different word.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full border border-antique-gold/50 px-5 py-2 text-xs tracking-[0.18em] text-antique-gold uppercase transition-colors hover:bg-antique-gold hover:text-obsidian"
            >
              Reset the menu
            </button>
          </div>
        ) : (
          <div key={gridKey} className="space-y-14">
            {sections.map((section) => (
              <div key={section.key} className="space-y-6">
                {section.title && (
                  <div className="flex items-end gap-5">
                    <div className="space-y-1">
                      <p className="text-[10px] tracking-[0.3em] text-antique-gold uppercase">
                        {CATEGORY_META[section.title].eyebrow}
                      </p>
                      <h2 className="font-harry text-3xl tracking-wide text-parchment sm:text-4xl">
                        {section.title}
                      </h2>
                    </div>
                    <p className="hidden pb-1 font-serif text-sm text-parchment/50 sm:block">
                      {CATEGORY_META[section.title].blurb}
                    </p>
                    <span
                      aria-hidden="true"
                      className="mb-2 h-px flex-1 bg-gradient-to-r from-antique-gold/40 to-transparent"
                    />
                  </div>
                )}

                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {section.items.map((item, i) => (
                    <div
                      key={item.id}
                      className="menu-rise"
                      style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                    >
                      <MenuCard
                        item={item}
                        inTrunk={qtyById.get(item.id) ?? 0}
                        justAdded={justAdded === item.id}
                        onOpen={setActive}
                        onAdd={addToTrunk}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="max-w-2xl font-serif text-sm text-parchment/45">
          Allergen and dietary details are given in good faith. Please tell your server about any
          allergies before ordering, as our kitchen handles gluten, dairy, eggs, nuts and
          coconut.
        </p>
      </section>

      {/* Floating Trunk summary */}
      {trunkCount > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
          <Link
            href="/cart"
            className="menu-rise pointer-events-auto flex items-center gap-4 border border-antique-gold/50 bg-obsidian/90 px-6 py-3 text-sm text-parchment shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-colors hover:border-candlelight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
            style={{ clipPath: chamfer(12) }}
          >
            <span>
              <span className="text-candlelight tabular-nums">{trunkCount}</span>{" "}
              {trunkCount === 1 ? "item" : "items"} in your Trunk
            </span>
            <span aria-hidden="true" className="text-antique-gold/40">
              ✦
            </span>
            <span className="font-semibold text-antique-gold tabular-nums">{money(trunkTotal)}</span>
            <span className="text-xs tracking-[0.18em] text-candlelight uppercase">Open Trunk →</span>
          </Link>
        </div>
      )}

      <ItemDialog
        item={active}
        inTrunk={active ? (qtyById.get(active.id) ?? 0) : 0}
        onClose={() => setActive(null)}
        onAdd={addToTrunk}
      />
    </>
  );
}