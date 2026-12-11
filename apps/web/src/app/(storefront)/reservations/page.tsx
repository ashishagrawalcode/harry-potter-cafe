"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";
import { LazySceneVideo } from "@/components/storefront/LazySceneVideo";

const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
};
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
};
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

// Open 10:00 to 23:30, last seating 22:30. Slots are mock-"full" deterministically.
const SLOTS = Array.from({ length: 26 }, (_, i) => {
  const m = 10 * 60 + i * 30;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
});
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const isFull = (date: string, t: string, party: number) =>
  hash(`${date}|${t}`) % (party > 6 ? 3 : 6) === 0;

const SEATING = [
  { id: "any", name: "No preference", note: "Seat us wherever the magic is", max: 12 },
  { id: "hall", name: "Great Hall Long Table", note: "Shared oak, floating candles", max: 12 },
  { id: "fire", name: "Fireside Nook", note: "Warm, low-lit, a little hidden", max: 6 },
  { id: "alcove", name: "Candlelit Alcove", note: "Quiet and intimate", max: 4 },
];

const OCCASIONS = ["None", "Birthday", "Anniversary", "Date night", "Celebration", "Business"];

const FIELD =
  "w-full rounded-lg border bg-obsidian/70 px-4 py-2.5 text-sm text-parchment placeholder:text-muted focus:border-antique-gold focus:outline-none";
const LABEL = "block space-y-1.5 text-xs tracking-wider text-antique-gold uppercase";

interface Reservation {
  code: string;
  name: string;
  email: string;
  date: string;
  time: string;
  party: number;
  seating: string;
  occasion: string;
}

function downloadICS(r: Reservation) {
  const [y, m, d] = r.date.split("-").map(Number);
  const [hh, mm] = r.time.split(":").map(Number);
  const local = (dt: Date) =>
    `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(y, m - 1, d, hh + 2, mm);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Forbidden Brew//Reservation//EN",
    "BEGIN:VEVENT",
    `UID:${r.code}@forbiddenbrew`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    "SUMMARY:Table at The Forbidden Brew",
    `DESCRIPTION:Party of ${r.party}. Reference ${r.code}.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `forbidden-brew-${r.code}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReservationsPage() {
  const [today, setToday] = useState("");
  const [nowMins, setNowMins] = useState(0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [party, setParty] = useState(2);
  const [seating, setSeating] = useState("any");
  const [occasion, setOccasion] = useState("None");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Reservation | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Resolved after mount so server and client markup match
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const n = new Date();
      setToday(toISO(n));
      setNowMins(n.getHours() * 60 + n.getMinutes());
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const isToday = date !== "" && date === today;

  const slotState = (t: string): "ok" | "past" | "full" => {
    if (isToday && mins(t) <= nowMins + 30) return "past";
    if (date && isFull(date, t, party)) return "full";
    return "ok";
  };

  const chosenTime = time && date && slotState(time) === "ok" ? time : "";
  const seat = SEATING.find((s) => s.id === seating)!;
  const seatValid = party <= seat.max;
  const effectiveSeating = seatValid ? seating : "any";
  const effectiveSeat = SEATING.find((s) => s.id === effectiveSeating)!;

  const quickDate = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    setDate(toISO(d));
    setErrors((e) => ({ ...e, date: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!date) next.date = "Choose a date.";
    else if (date < today) next.date = "That date has already passed.";
    if (!chosenTime) next.time = "Choose an available time.";
    if (name.trim().length < 2) next.name = "Tell us who the table is for.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter an email for the owl to find.";
    setErrors(next);

    if (Object.keys(next).length) {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      );
      return;
    }

    const code = `TFB-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setDone({
      code,
      name: name.trim(),
      email: email.trim(),
      date,
      time: chosenTime,
      party,
      seating: effectiveSeat.name,
      occasion,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    setDone(null);
    setTime("");
    setNotes("");
    setErrors({});
  };

  const slotGroups = [
    { label: "Daytime", slots: SLOTS.filter((t) => mins(t) < 17 * 60) },
    { label: "Evening", slots: SLOTS.filter((t) => mins(t) >= 17 * 60) },
  ];

  return (
    <section className="mx-auto w-full max-w-6xl space-y-10 px-6 py-16">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">Great Hall Seating</p>
        <EnchantedHeading
          text="Reserve a Table"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      {done ? (
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="space-y-6 border border-antique-gold/40 bg-midnight-forest/70 p-8 md:p-10">
            <div className="space-y-2">
              <p className="font-harry text-4xl text-antique-gold">Owl Post Dispatched</p>
              <p className="font-serif text-lg text-parchment/80">
                A confirmation is flying to <span className="text-candlelight">{done.email}</span>. This is a
                preview booking; real confirmations arrive in a later phase.
              </p>
            </div>
            <dl className="grid gap-x-8 gap-y-4 border-y border-dashed border-antique-gold/30 py-6 sm:grid-cols-2">
              {[
                ["Reference", done.code],
                ["Name", done.name],
                ["Date", fmtDate(done.date)],
                ["Time", fmtTime(done.time)],
                ["Party", `${done.party} ${done.party === 1 ? "guest" : "guests"}`],
                ["Seating", done.seating],
                ...(done.occasion !== "None" ? [["Occasion", done.occasion]] : []),
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] tracking-[0.22em] text-antique-gold/80 uppercase">{k}</dt>
                  <dd className="font-serif text-lg text-parchment">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => downloadICS(done)}
                className="rounded-full border border-antique-gold bg-antique-gold px-6 py-2.5 text-xs tracking-[0.16em] text-obsidian uppercase hover:opacity-90"
              >
                Add to Calendar
              </button>
              <Link
                href="/menu"
                className="rounded-full border border-antique-gold/40 px-6 py-2.5 text-xs tracking-[0.16em] text-antique-gold uppercase hover:bg-antique-gold hover:text-obsidian"
              >
                Preview the Menu
              </Link>
              <button
                type="button"
                onClick={reset}
                className="rounded-full px-4 py-2.5 text-xs tracking-[0.16em] text-parchment/60 uppercase hover:text-candlelight"
              >
                Another booking
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
          <form ref={formRef} onSubmit={submit} noValidate className="space-y-9">
            {/* When */}
            <fieldset className="space-y-4">
              <legend className="text-xs tracking-[0.24em] text-antique-gold uppercase">When</legend>
              <div className="flex flex-wrap items-end gap-3">
                <label className={`${LABEL} w-full sm:w-auto`}>
                  Date
                  <input
                    type="date"
                    min={today || undefined}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setErrors((x) => ({ ...x, date: "" }));
                    }}
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? "err-date" : undefined}
                    className={`${FIELD} ${errors.date ? "border-red-400/70" : "border-antique-gold/30"}`}
                  />
                </label>
                {[
                  ["Today", 0],
                  ["Tomorrow", 1],
                  ["In a week", 7],
                ].map(([l, o]) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => quickDate(o as number)}
                    disabled={!today}
                    className="rounded-full border border-antique-gold/30 px-4 py-2 text-[11px] tracking-[0.14em] text-parchment/80 uppercase hover:border-antique-gold hover:text-candlelight"
                  >
                    {l}
                  </button>
                ))}
              </div>
              {errors.date && <p id="err-date" className="text-sm text-red-300">{errors.date}</p>}

              <div className="space-y-4" role="radiogroup" aria-label="Time">
                {!date ? (
                  <p className="font-serif text-parchment/50">Pick a date to see available times.</p>
                ) : (
                  slotGroups.map((g) => (
                    <div key={g.label} className="space-y-2">
                      <p className="text-[10px] tracking-[0.22em] text-parchment/50 uppercase">{g.label}</p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {g.slots.map((t) => {
                          const st = slotState(t);
                          const on = chosenTime === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              disabled={st !== "ok"}
                              title={st === "full" ? "Fully booked" : st === "past" ? "Too soon" : undefined}
                              onClick={() => {
                                setTime(t);
                                setErrors((x) => ({ ...x, time: "" }));
                              }}
                              className={`border px-2 py-2 text-xs tabular-nums transition-colors ${on
                                  ? "border-candlelight bg-antique-gold text-obsidian"
                                  : st === "ok"
                                    ? "border-antique-gold/30 text-parchment hover:border-antique-gold"
                                    : "border-antique-gold/10 text-parchment/25 line-through"
                                }`}
                            >
                              {fmtTime(t)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
                {errors.time && <p className="text-sm text-red-300">{errors.time}</p>}
              </div>
            </fieldset>

            {/* Who */}
            <fieldset className="space-y-4">
              <legend className="text-xs tracking-[0.24em] text-antique-gold uppercase">Party &amp; seating</legend>
              <div className="flex flex-wrap items-center gap-5">
                <div className="space-y-1.5">
                  <span className="text-xs tracking-wider text-antique-gold uppercase">Guests</span>
                  <div className="flex items-center rounded-full border border-antique-gold/40">
                    <button
                      type="button"
                      aria-label="Fewer guests"
                      disabled={party <= 1}
                      onClick={() => setParty((p) => p - 1)}
                      className="h-10 w-10 text-lg text-parchment/80 hover:text-candlelight disabled:opacity-30"
                    >
                      −
                    </button>
                    <output aria-live="polite" className="w-10 text-center text-sm text-parchment">{party}</output>
                    <button
                      type="button"
                      aria-label="More guests"
                      disabled={party >= 12}
                      onClick={() => setParty((p) => p + 1)}
                      className="h-10 w-10 text-lg text-parchment/80 hover:text-candlelight disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
                <label className={LABEL}>
                  Occasion
                  <select
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    className={`${FIELD} border-antique-gold/30`}
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              </div>
              {party > 8 && (
                <p className="font-serif text-sm text-candlelight">
                  For parties over eight, we&apos;ll confirm availability by owl before holding the table.
                </p>
              )}

              <div role="radiogroup" aria-label="Seating" className="grid gap-3 sm:grid-cols-2">
                {SEATING.map((s) => {
                  const ok = party <= s.max;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={effectiveSeating === s.id}
                      aria-disabled={!ok}
                      onClick={() => ok && setSeating(s.id)}
                      className={`card-enchanted p-4 text-left ${effectiveSeating === s.id ? "border-candlelight bg-antique-gold/15" : ""} ${ok ? "" : "opacity-35"}`}
                    >
                      <span className="block font-display text-sm text-parchment">{s.name}</span>
                      <span className="mt-1 block text-xs text-parchment/60">
                        {ok ? s.note : `Seats up to ${s.max}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Contact */}
            <fieldset className="space-y-4">
              <legend className="text-xs tracking-[0.24em] text-antique-gold uppercase">Your details</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Guest name
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hermione Granger"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "err-name" : undefined}
                    className={`${FIELD} ${errors.name ? "border-red-400/70" : "border-antique-gold/30"}`}
                  />
                  {errors.name && <span id="err-name" className="block text-sm tracking-normal text-red-300 normal-case">{errors.name}</span>}
                </label>
                <label className={LABEL}>
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owl@hogsmeade.example"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "err-email" : undefined}
                    className={`${FIELD} ${errors.email ? "border-red-400/70" : "border-antique-gold/30"}`}
                  />
                  {errors.email && <span id="err-email" className="block text-sm tracking-normal text-red-300 normal-case">{errors.email}</span>}
                </label>
              </div>
              <label className={LABEL}>
                Anything we should know? (optional)
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Allergies, a high chair, a surprise cake…"
                  className={`${FIELD} resize-none border-antique-gold/30`}
                />
              </label>
            </fieldset>

            <button
              type="submit"
              className="rounded-full border border-antique-gold bg-antique-gold px-8 py-3 text-xs tracking-[0.18em] text-obsidian uppercase hover:opacity-90"
            >
              Request Table
            </button>
          </form>

          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <LazySceneVideo
              src="/assets/videos/entrance/reservation-invitation.mp4"
              poster="/assets/images/posters/secrets-poster.webp"
              label="Candlelit Great Hall dining invitation"
            />
            <div className="space-y-4 border border-antique-gold/25 bg-midnight-forest/60 p-6">
              <p className="text-[10px] tracking-[0.26em] text-antique-gold uppercase">Your seat</p>
              <dl className="space-y-3 font-serif text-lg text-parchment">
                <div className="flex justify-between gap-4">
                  <dt className="text-parchment/55">Date</dt>
                  <dd>{date ? fmtDate(date) : "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-parchment/55">Time</dt>
                  <dd>{chosenTime ? fmtTime(chosenTime) : "-"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-parchment/55">Guests</dt>
                  <dd>{party}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-parchment/55">Seating</dt>
                  <dd className="text-right">{effectiveSeat.name}</dd>
                </div>
              </dl>
              <p className="border-t border-antique-gold/15 pt-3 text-xs text-parchment/50">
                Tables are held for 15 minutes. Open daily, 10:00 AM to 11:30 PM; last seating 10:30 PM.
              </p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}