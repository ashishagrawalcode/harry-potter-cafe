import { EnchantedHeading } from "@/components/storefront/EnchantedHeading";

export default function ProfilePage() {
  return (
    <section className="mx-auto max-w-4xl space-y-8 px-6 py-16">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.3em] text-antique-gold uppercase">
          Wizard&apos;s Passport
        </p>
        <EnchantedHeading
          text="Your Magical Identity"
          as="h1"
          trigger="mount"
          className="font-harry text-5xl text-parchment sm:text-6xl"
        />
      </div>

      <div className="grid gap-6 rounded-2xl border border-antique-gold/25 bg-midnight-forest/60 p-8 sm:grid-cols-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">House</p>
          <p className="mt-1 font-display text-xl text-antique-gold">
            Unassigned (Mock)
          </p>
        </div>
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">
            Loyalty Points
          </p>
          <p className="mt-1 font-display text-xl text-parchment">120 pts</p>
        </div>
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">
            Achievements
          </p>
          <p className="mt-1 font-display text-xl text-parchment">
            First Visit
          </p>
        </div>
      </div>
    </section>
  );
}
