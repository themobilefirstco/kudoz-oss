"use client";

import { cn } from "@/lib/utils";

interface KudozCoinProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  animate?: boolean;
}

const sizes = {
  sm: "w-5 h-5 text-[10px]",
  md: "w-8 h-8 text-xs",
  lg: "w-10 h-10 text-sm",
  xl: "w-14 h-14 text-lg",
};

export function KudozCoin({
  size = "md",
  className,
  animate = false,
}: KudozCoinProps) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center rounded-full",
        "bg-gradient-to-br from-[oklch(0.92_0.14_92)] via-[oklch(0.85_0.17_90)] to-[oklch(0.72_0.17_65)]",
        "shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-2px_4px_rgba(0,0,0,0.2),0_2px_8px_rgba(247,147,26,0.3)]",
        "border-2 border-kudoz-gold-dark/30",
        animate && "coin-shine",
        sizes[size],
        className
      )}
    >
      <span className="font-heading font-bold text-white drop-shadow-sm">
        K
      </span>
    </div>
  );
}

export function KudozAmount({
  amount,
  size = "md",
  className,
}: {
  amount: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const textSizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
    xl: "text-3xl",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono font-bold",
        textSizes[size],
        className
      )}
    >
      <KudozCoin size={size === "xl" ? "lg" : size === "lg" ? "md" : "sm"} />
      {amount.toLocaleString()}
    </span>
  );
}
