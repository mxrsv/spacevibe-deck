import * as Dialog from "@radix-ui/react-dialog";
import * as Switch from "@radix-ui/react-switch";
import * as Select from "@radix-ui/react-select";
import * as Popover from "@radix-ui/react-popover";
import { cva, type VariantProps } from "class-variance-authority";
import clsx from "clsx";
import { forwardRef } from "preact/compat";
import { useState } from "preact/hooks";

const button = cva("inline-flex items-center justify-center rounded-md text-sm font-medium", {
  variants: { tone: { solid: "bg-accent/50", ghost: "hover:bg-accent" }, size: { sm: "h-8 px-2", md: "h-9 px-3" } },
  defaultVariants: { tone: "solid", size: "md" },
});
type ButtonProps = VariantProps<typeof button> & { onClick?: () => void; children: string };
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ tone, size, ...rest }, ref) {
  return <button ref={ref} type="button" class={clsx(button({ tone, size }))} {...rest} />;
});

export function Probe() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const [theme, setTheme] = useState("graphite");
  return (
    <div class="flex items-center gap-4 p-4" data-probe>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button>Open dialog</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay class="fixed inset-0 z-50" style={{ background: "rgba(0,0,0,.5)" }} />
          <Dialog.Content class="fixed z-50 p-4 rounded-lg border" style={{ top: 120, left: 200, background: "#222", color: "#eee" }}>
            <Dialog.Title>Reset page</Dialog.Title>
            <Dialog.Description>Resets Font size.</Dialog.Description>
            <input data-probe-input aria-label="name" />
            <Dialog.Close asChild>
              <Button tone="ghost">Cancel</Button>
            </Dialog.Close>
            <Button onClick={() => setOpen(false)}>Reset</Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Switch.Root checked={on} onCheckedChange={setOn} aria-label="Sound" data-probe-switch>
        <Switch.Thumb />
      </Switch.Root>
      <span data-probe-switch-state>{on ? "on" : "off"}</span>
      <Select.Root value={theme} onValueChange={setTheme}>
        <Select.Trigger aria-label="Theme" data-probe-select>
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Content position="popper" style={{ background: "#222", color: "#eee", zIndex: 60 }}>
            <Select.Viewport>
              <Select.Item value="graphite"><Select.ItemText>Graphite</Select.ItemText></Select.Item>
              <Select.Item value="paper"><Select.ItemText>Paper</Select.ItemText></Select.Item>
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      <Popover.Root>
        <Popover.Trigger asChild>
          <Button tone="ghost">Popover</Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content style={{ background: "#222", color: "#eee", zIndex: 60 }} data-probe-popover>
            Pop content
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
