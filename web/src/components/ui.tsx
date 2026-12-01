// Reglage och flikar: Radix-primitiver i shadcn-stil, men med egen styling enligt docs/design.md.
import * as SliderPrimitive from "@radix-ui/react-slider";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function Slider({ className, ...props }: ComponentProps<typeof SliderPrimitive.Root>) {
  return (
    <SliderPrimitive.Root
      className={cx("relative flex h-6 w-full touch-none select-none items-center", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-px w-full grow bg-ink">
        <SliderPrimitive.Range className="absolute h-[3px] -translate-y-px bg-ink" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className="block h-4 w-2.5 cursor-grab border border-ink bg-paper transition-colors hover:bg-ember active:cursor-grabbing"
        aria-label={props["aria-label"]}
      />
    </SliderPrimitive.Root>
  );
}

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cx("flex flex-wrap gap-x-6 gap-y-1 border-b border-ink", className)}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cx(
        "-mb-px cursor-pointer border-b-[3px] border-transparent pb-1.5 pt-2 font-narrow text-sm font-bold uppercase tracking-[0.08em] text-coal",
        "hover:text-ink data-[state=active]:border-ember data-[state=active]:text-ink",
        className,
      )}
      {...props}
    />
  );
}

export const TabsContent = TabsPrimitive.Content;
