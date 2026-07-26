import { buttonVariants } from "./variants";
import type { ButtonProps } from "./types";

export function Button({
  variant = "primary",
  size = "md",
  active = false,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, active, className })}
      {...props}
    />
  );
}
