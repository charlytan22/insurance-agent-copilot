import { cva } from "class-variance-authority";
import type { ClassValue } from "clsx";
import { cn } from "@/lib/utils";

const button = cva(
  "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-primary-hover",
        outline: "border border-line bg-white text-ink hover:bg-surface",
        ghost: "text-muted hover:bg-surface hover:text-ink",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export function buttonClass(variant?: "primary" | "outline" | "ghost", className?: ClassValue) {
  return cn(button({ variant }), className);
}
