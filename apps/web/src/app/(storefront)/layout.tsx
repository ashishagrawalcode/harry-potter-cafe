import { StorefrontNavigation } from "@/components/layouts/StorefrontNavigation";
import { OwlPostFooter } from "@/components/layouts/OwlPostFooter";
import { WorldCanvas } from "@/components/three/WorldCanvas";
import { AudioManager } from "@/components/storefront/AudioManager";
import { ScrollController } from "@/components/storefront/ScrollController";

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <WorldCanvas />
      <ScrollController />
      <AudioManager />
      <StorefrontNavigation />
      <main className="pointer-events-none relative z-10 flex-1 pt-20 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_form]:pointer-events-auto [&_input]:pointer-events-auto [&_.pointer-events-auto]:pointer-events-auto">
        {children}
      </main>
      <div className="relative z-10">
        <OwlPostFooter />
      </div>
    </div>
  );
}
