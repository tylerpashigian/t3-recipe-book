"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";

import { cn } from "~/lib/utils";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Trigger>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
  > & {
    variant?: "default" | "highlight";
  }
>(({ variant = "default", ...props }, ref) => (
  <PopoverPrimitive.Trigger
    {...withoutStyleOverrides(props)}
    ref={ref}
    className={
      variant === "highlight"
        ? "inline-flex whitespace-nowrap rounded bg-forked-secondary-foreground/20 px-1 py-0.5 text-left leading-none"
        : undefined
    }
  />
));
PopoverTrigger.displayName = "PopoverTrigger";

const popoverVariants = {
  default: "w-72 p-4",
  detail: "w-auto max-w-[16rem] break-words p-3 text-sm leading-relaxed",
  picker: "w-[var(--radix-popover-trigger-width)] p-0",
};

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
  > & {
    variant?: keyof typeof popoverVariants;
  }
>(
  (
    { align = "center", sideOffset = 4, variant = "default", ...props },
    ref,
  ) => (
    // Keep content in its current portal so it remains scrollable inside dialogs.
    <PopoverPrimitive.Content
      {...withoutStyleOverrides(props)}
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 rounded-md border bg-popover text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        popoverVariants[variant],
      )}
    />
  ),
);
PopoverContent.displayName = "PopoverContent";

export { Popover, PopoverTrigger, PopoverContent };
