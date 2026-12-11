"use client";

import Link from "next/link";

interface MagicalButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  external?: boolean;
  ariaLabel?: string;
  className?: string;
}

const SIZES = {
  sm: "px-5 py-2 text-[11px]",
  md: "px-7 py-3 text-xs",
  lg: "px-9 py-4 text-sm",
} as const;

const VARIANTS = {
  primary:
    "bg-antique-gold text-obsidian shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_24px_rgba(196,162,100,0.18)] hover:bg-gold-highlight",
  outline:
    "border border-antique-gold/55 bg-obsidian/65 text-parchment shadow-[inset_0_0_14px_rgba(196,162,100,0.12)] hover:border-candlelight hover:bg-antique-gold/15",
  ghost:
    "border border-transparent bg-transparent text-antique-gold hover:border-antique-gold/40 hover:text-candlelight",
} as const;

export function MagicalButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  disabled = false,
  external = false,
  ariaLabel,
  className = "",
}: MagicalButtonProps) {
  const base =
    "btn-enchanted group inline-flex items-center justify-center gap-2 font-semibold tracking-[0.2em] uppercase transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-antique-gold motion-reduce:transition-none";
  const state = disabled ? "pointer-events-none opacity-50" : "";
  const classes = `${base} ${SIZES[size]} ${VARIANTS[variant]} ${state} ${className}`;

  const content = (
    <>
      <span
        aria-hidden="true"
        className="text-[10px] opacity-70 transition-transform duration-300 group-hover:rotate-45 motion-reduce:transition-none"
      >
        ✦
      </span>
      <span className="btn-label">{children}</span>
    </>
  );

  if (href) {
    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : undefined}
          className={classes}
        >
          {content}
        </a>
      );
    }
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={classes}
    >
      {content}
    </button>
  );
}