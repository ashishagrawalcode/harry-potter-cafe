import type { Metadata } from "next";
import localFont from "next/font/local";
import { Cinzel, Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const harryFont = localFont({
  src: "../../public/fonts/harryp.ttf",
  variable: "--font-harry",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Forbidden Brew — Immersive Wizarding Café",
  description:
    "An enchanted Gothic café experience with real-time 3D environments, signature potions, and artisan cuisine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${harryFont.variable} ${cinzel.variable} ${cormorant.variable} ${inter.variable}`}
    >
      <body className="min-h-screen bg-obsidian text-parchment selection:bg-antique-gold/30 selection:text-parchment">
        {children}
      </body>
    </html>
  );
}
