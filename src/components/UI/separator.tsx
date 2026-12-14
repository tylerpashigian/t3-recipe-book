"use client";

import * as React from "react";
import * as SeparatorPrimitive from "@radix-ui/react-separator";

import { cn } from "~/lib/utils";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorPrimitive.Root>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>
  > & { variant?: "default" | "subtle" }
>(
  (
    {
      variant = "default",
      orientation = "horizontal",
      decorative = true,
      ...props
    },
    ref,
  ) => (
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        variant === "subtle" && "rounded-full bg-gray-300 dark:opacity-50",
      )}
      {...withoutStyleOverrides(props)}
    />
  ),
);
Separator.displayName = SeparatorPrimitive.Root.displayName;

export { Separator };

export default function Divider() {
  return <Separator decorative={false} variant="subtle" />;
}
