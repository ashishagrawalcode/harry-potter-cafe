"use client";

import Link from "next/link";

interface MagicalButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "outline";
  className?: string;
}

export function MagicalButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  className = "",
}: MagicalButtonProps) {
  const base =
    "btn-enchanted group inline-flex items-center justify-center gap-2 px-7 py-3 text-xs font-semibold tracking-[0.2em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold";
  const styles =
    variant === "primary"
      ? "bg-antique-gold text-obsidian shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-gold-highlight"
      : "border border-antique-gold/55 bg-obsidian/65 text-parchment shadow-[inset_0_0_14px_rgba(196,162,100,0.12)] hover:border-candlelight hover:bg-antique-gold/15";

  const content = (
    <>
      <span
        aria-hidden="true"
        className="text-[10px] opacity-70 transition-transform duration-300 group-hover:rotate-45"
      >
        ✦
      </span>
      <span className="btn-label">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={`${base} ${styles} ${className}`}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${base} ${styles} ${className}`}
    >
      {content}
    </button>
  );
}
