import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/lib/cn";
import { withRef } from "./with-ref";

/**
 * The field recipe of the mock (`chrome.css` `.field`, spec 2026-11-05-ui-recipes-ratchet RCP-3):
 * the `--input-bg` ground, a 1px `--control-frame` frame that steps to `--control-frame-hover`
 * with a hover wash, radius 4, and 28 or 32 high with 8 or 12 of padding. The text field is the
 * one control that paints a focus ring (CMP-9, RCP-9): 3px of `--focus-ring`, the frame turning
 * `--focus-border`.
 */
const SIZES = {
  28: "h-(--control-h-28) px-(--control-pad-28)",
  32: "h-(--control-h-32) px-(--control-pad-32)",
} as const;

const Input = withRef(function Input({
  className,
  type,
  size = 32,
  ...props
}: Omit<InputPrimitive.Props, "ref" | "className" | "size"> & {
  className?: string;
  /** The control's height: 28 inside a dense bar, 32 elsewhere. */
  size?: keyof typeof SIZES;
}) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "w-full min-w-0 rounded-(--radius-control) border border-(--control-frame) bg-(--input-bg) py-0 text-sm text-(--text-primary) transition-colors duration-(--duration) ease-(--ease) outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-foreground placeholder:text-(--text-faint) hover:border-(--control-frame-hover) hover:bg-[linear-gradient(var(--state-hover-bg),var(--state-hover-bg))] focus-visible:border-(--focus-border) focus-visible:ring-[3px] focus-visible:ring-(--focus-ring) disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-(--state-disabled-opacity) aria-invalid:border-(--status-failed)",
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});

export { Input };
