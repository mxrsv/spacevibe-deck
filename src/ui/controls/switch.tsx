import clsx from "clsx";
import type { JSX } from "preact";
import { forwardRef } from "preact/compat";

type SwitchProps = Omit<
  JSX.HTMLAttributes<HTMLButtonElement>,
  "onClick" | "role" | "checked" | "label"
> & {
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  /** The accessible name; the switch has no visible text. */
  label: string;
};

/**
 * The Settings switch: a 28x16 track and a 12px thumb, shadcn's shape at Deck density.
 * `data-state` carries the value for the track and thumb variants; `aria-checked` carries
 * it for assistive technology. An unavailable switch passes `aria-disabled` and keeps its
 * tab stop so its tooltip stays reachable (DL-23.6); `disabled` removes it.
 */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, onToggle, label, class: className, ...rest },
  ref,
) {
  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-state={checked ? "checked" : "unchecked"}
      class={clsx(
        "group relative inline-flex h-16 w-28 shrink-0 items-center rounded-full border border-transparent bg-hair-strong p-0",
        "cursor-pointer transition-colors motion-reduce:transition-none",
        "data-[state=checked]:bg-primary",
        "focus-visible:border-accent focus-visible:outline-3 focus-visible:outline-accent/35",
        "disabled:cursor-default disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-50",
        className,
      )}
      onClick={onToggle}
    >
      <span
        class={clsx(
          "pointer-events-none block size-12 translate-x-0 rounded-full bg-primary",
          "transition-transform motion-reduce:transition-none",
          "group-data-[state=checked]:translate-x-14 group-data-[state=checked]:bg-bg",
        )}
      />
    </button>
  );
});
