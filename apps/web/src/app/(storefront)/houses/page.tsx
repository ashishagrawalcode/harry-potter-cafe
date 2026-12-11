"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";
import { HouseCrest } from "@/components/storefront/HouseCrest";
import { SpatialCard } from "@/components/ui/SpatialCard";
import { HOUSES, houseByName, type HouseName } from "@/data/houses";
import { readHouse, saveHouse } from "@/lib/passport";

const QUESTIONS: { q: string; a: { text: string; house: HouseName }[] }[] = [
  {
    q: "A door in the old castle is locked, and nobody has the key. You…",
    a: [
      { text: "Put your shoulder to it and find out what happens", house: "Gryffindor" },
      { text: "Find out who does have the key, and what they want", house: "Slytherin" },
      { text: "Study the lock until you understand how it thinks", house: "Ravenclaw" },
      { text: "Wait with friends and try it together", house: "Hufflepuff" },
    ],
  },
  {
    q: "Which brew is calling your name?",
    a: [
      { text: "Phoenix Ember Latte: bold, smoky, a little dangerous", house: "Gryffindor" },
      { text: "Polyjuice Matcha: strange, transformative, unforgettable", house: "Slytherin" },
      { text: "Moonlit Hot Cocoa: quiet, clever, best with a book", house: "Ravenclaw" },
      { text: "The Forbidden Butterbeer: warm, generous, shared", house: "Hufflepuff" },
    ],
  },
  {
    q: "What do you admire most in a friend?",
    a: [
      { text: "Courage when it counts", house: "Gryffindor" },
      { text: "Drive that never quits", house: "Slytherin" },
      { text: "A mind that keeps surprising you", house: "Ravenclaw" },
      { text: "Loyalty, no matter what", house: "Hufflepuff" },
    ],
  },
  {
    q: "A free evening in the Great Hall. Where do we find you?",
    a: [
      { text: "Accepting a dare from a complete stranger", house: "Gryffindor" },
      { text: "Quietly planning three moves ahead", house: "Slytherin" },
      { text: "In a corner with a very old book", house: "Ravenclaw" },
      { text: "Making sure everyone has a seat and a plate", house: "Hufflepuff" },
    ],
  },
];

const CSS = `
@keyframes hs-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes hs-pulse { 0%, 100% { transform: scale(.9); opacity: .5; } 50% { transform: scale(1.15); opacity: 1; } }
.hs-rise { animation: hs-rise .5s cubic-bezier(.22,1,.36,1) backwards; }
.hs-pulse { animation: hs-pulse 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .hs-rise, .hs-pulse { animation: none; } }
`;

type Phase = "quiz" | "thinking" | "result";

export default function HousesPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<HouseName[]>([]);
  const [phase, setPhase] = useState<Phase>("quiz");
  const [resultName, setResultName] = useState<HouseName | null>(null);
  const [barsOn, setBarsOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = readHouse();
    if (saved) {
      queueMicrotask(() => {
        setResultName(saved);
        setPhase("result");
      });
    }
    const t = setTimeout(() => setBarsOn(true), 200);
    return () => {
      clearTimeout(t);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const finalize = (name: HouseName) => {
    setResultName(name);
    saveHouse(name);
    setPhase("result");
  };

  const choose = (house: HouseName) => {
    const next = [...answers, house];
    setAnswers(next);
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
      return;
    }
    setPhase("thinking");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => {
      const tally = new Map<HouseName, number>();
      next.forEach((h) => tally.set(h, (tally.get(h) ?? 0) + 1));
      const top = Math.max(...Array.from(tally.values()));
      const tied = Array.from(tally.entries())
        .filter(([, n]) => n === top)
        .map(([h]) => h);
      finalize(tied[Math.floor(Math.random() * tied.length)]);
    }, reduced ? 300 : 2000);
  };

  const back = () => {
    if (step === 0) return;
    setStep(step - 1);
    setAnswers(answers.slice(0, -1));
  };

  const resort = () => {
    setStep(0);
    setAnswers([]);
    setPhase("quiz");
  };

  const result = houseByName(resultName);
  const activeVideo = result?.video ?? "/assets/videos/houses/sorting-hat-awakening.mp4";

  const ranked = [...HOUSES].sort((a, b) => b.points - a.points);
  const max = ranked[0].points;
  const min = ranked[ranked.length - 1].points;

  return (
    <>
      <style>{CSS}</style>
      <section className="w-full space-y-14 px-6 py-16 md:px-14 lg:px-20">
        <div className="space-y-3">
          <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
            Sorting Ceremony &amp; House Cup
          </p>
          <EnchantedHeading
            text="Discover Your House"
            as="h1"
            trigger="mount"
            className="font-harry text-5xl text-parchment sm:text-6xl"
          />
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-2">
          <SpatialCard className="p-6">
            <LazySceneVideo
              key={activeVideo}
              src={activeVideo}
              poster="/assets/images/posters/sorting-poster.webp"
              label={result ? `${result.name} House Reveal` : "The Sorting Hat Ceremony"}
            />
          </SpatialCard>

          <SpatialCard className="min-h-[26rem] p-8">
            <div aria-live="polite" className="flex h-full flex-col justify-center">
              {phase === "quiz" && (
                <div key={step} className="hs-rise space-y-6">
                  <div className="flex items-center justify-between">
                    <ol className="flex items-center gap-2" aria-label={`Question ${step + 1} of ${QUESTIONS.length}`}>
                      {QUESTIONS.map((_, i) => (
                        <li
                          key={i}
                          aria-hidden="true"
                          className={`h-2 w-2 rotate-45 transition-all ${i < step
                              ? "bg-antique-gold"
                              : i === step
                                ? "bg-candlelight shadow-[0_0_8px_2px_rgba(242,187,104,0.7)]"
                                : "bg-antique-gold/20"
                            }`}
                        />
                      ))}
                    </ol>
                    <span className="text-[11px] tracking-[0.2em] text-parchment/50 uppercase">
                      {step + 1} / {QUESTIONS.length}
                    </span>
                  </div>

                  <h2 className="font-display text-2xl leading-snug text-parchment">
                    {QUESTIONS[step].q}
                  </h2>

                  <div className="grid gap-3">
                    {QUESTIONS[step].a.map((opt, i) => (
                      <button
                        key={opt.text}
                        type="button"
                        onClick={() => choose(opt.house)}
                        className="group flex items-start gap-4 border border-antique-gold/30 bg-obsidian/60 p-4 text-left font-serif text-lg text-parchment transition-all hover:border-candlelight hover:bg-antique-gold/10 hover:text-candlelight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
                      >
                        <span aria-hidden="true" className="mt-1 font-sans text-xs text-antique-gold/60 group-hover:text-candlelight">
                          {String.fromCharCode(65 + i)}
                        </span>
                        {opt.text}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      onClick={back}
                      disabled={step === 0}
                      className="tracking-[0.18em] text-parchment/60 uppercase transition-colors hover:text-candlelight disabled:opacity-0"
                    >
                      ← Previous
                    </button>
                    <div className="flex flex-wrap items-center gap-2 text-parchment/50">
                      <span>Already know?</span>
                      {HOUSES.map((h) => (
                        <button
                          key={h.name}
                          type="button"
                          onClick={() => finalize(h.name)}
                          aria-label={`Choose ${h.name} directly`}
                          className="flex h-7 w-6 items-center justify-center transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold"
                        >
                          <HouseCrest color={h.color} className="h-full w-full" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {phase === "thinking" && (
                <div className="hs-rise flex flex-col items-center gap-6 py-10 text-center">
                  <span
                    aria-hidden="true"
                    className="hs-pulse h-16 w-16 rounded-full border border-antique-gold/60 bg-[radial-gradient(circle,rgba(242,187,104,0.5),transparent_70%)]"
                  />
                  <p className="font-harry text-3xl text-candlelight">The Hat is thinking…</p>
                  <p className="font-serif text-parchment/60">Weighing courage, cunning, wit and loyalty.</p>
                </div>
              )}

              {phase === "result" && result && (
                <div className="hs-rise space-y-6 text-center">
                  <HouseCrest
                    color={result.color}
                    className="mx-auto h-28 w-24"
                  />
                  <div className="space-y-2">
                    <p className="text-[11px] tracking-[0.28em] text-antique-gold uppercase">
                      The Sorting Hat proclaims
                    </p>
                    <p
                      className="font-harry text-6xl"
                      style={{ color: result.color, textShadow: `0 0 36px ${result.color}99` }}
                    >
                      {result.name}!
                    </p>
                    <p className="font-serif text-lg text-parchment/60 italic">“{result.motto}”</p>
                  </div>
                  <p className="mx-auto max-w-md font-serif text-lg text-parchment/80">{result.blurb}</p>
                  <p className="text-sm text-parchment/70">
                    Your signature brew:{" "}
                    <Link href="/menu" className="text-candlelight underline underline-offset-4">
                      {result.brew}
                    </Link>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <Link
                      href="/profile"
                      className="rounded-full border border-antique-gold bg-antique-gold/10 px-6 py-2.5 text-xs tracking-[0.18em] text-antique-gold uppercase transition-colors hover:bg-antique-gold hover:text-obsidian"
                    >
                      View Passport
                    </Link>
                    <button
                      type="button"
                      onClick={resort}
                      className="rounded-full border border-antique-gold/30 px-6 py-2.5 text-xs tracking-[0.18em] text-parchment/80 uppercase transition-colors hover:border-antique-gold hover:text-candlelight"
                    >
                      Sort Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </SpatialCard>
        </div>

        {/* House Cup */}
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-[10px] tracking-[0.3em] text-antique-gold uppercase">Standings</p>
              <h2 className="font-harry text-4xl text-parchment">The House Cup</h2>
            </div>
            <ol className="space-y-4">
              {ranked.map((h, i) => {
                const mine = h.name === resultName;
                const width = 40 + ((h.points - min) / (max - min || 1)) * 60;
                return (
                  <li
                    key={h.name}
                    className={`space-y-2 border p-4 transition-colors ${mine ? "bg-antique-gold/5" : "border-antique-gold/15"
                      }`}
                    style={mine ? { borderColor: h.color } : undefined}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-3 font-display text-lg text-parchment">
                        <span className="w-4 text-xs text-antique-gold/60 tabular-nums">{i + 1}</span>
                        <HouseCrest color={h.color} className="h-7 w-6" />
                        {h.name}
                        {mine && (
                          <span className="rounded-full bg-antique-gold px-2 py-0.5 text-[9px] font-semibold tracking-[0.16em] text-obsidian uppercase">
                            You
                          </span>
                        )}
                      </span>
                      <span className="text-right text-sm font-semibold text-antique-gold tabular-nums">
                        {h.points.toLocaleString()} pts
                        {i > 0 && (
                          <span className="block text-[11px] font-normal text-parchment/50">
                            −{(max - h.points).toLocaleString()} behind
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-1.5 bg-antique-gold/10">
                      <div
                        className="h-full origin-left transition-transform duration-[1300ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                        style={{
                          width: `${width}%`,
                          background: `linear-gradient(90deg, ${h.color}88, ${h.color})`,
                          boxShadow: `0 0 12px ${h.color}77`,
                          transform: barsOn ? "scaleX(1)" : "scaleX(0)",
                          transitionDelay: `${i * 120}ms`,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="text-xs text-parchment/40">
              Mock standings. Bars are scaled relative to the closest race.
            </p>
          </div>

          <SpatialCard className="p-6">
            <LazySceneVideo
              src="/assets/videos/houses/house-cup.mp4"
              poster="/assets/images/posters/sorting-poster.webp"
              label="The House Cup"
            />
          </SpatialCard>
        </div>
      </section>
    </>
  );
}