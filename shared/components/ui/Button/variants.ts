import { cn } from "@/shared/lib/cn";
import type { ButtonSize, ButtonVariant } from "./types";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand-700 text-brand-50 hover:bg-brand-950",
  secondary:
    "bg-brand-50 text-brand-950 border border-brand-300 hover:bg-brand-300/40",
  ghost: "bg-transparent text-brand-50 hover:bg-brand-700/40",
  danger: "bg-red-700 text-white hover:bg-red-800",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
};

const activeFill = "bg-brand-700/80 text-brand-50";

export function buttonVariants(options: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  active?: boolean;
  className?: string;
}) {
  const {
    variant = "primary",
    size = "md",
    active = false,
    className,
  } = options;

  return cn(base, variants[variant], sizes[size], active && activeFill, className);
}
