import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "~/lib/utils";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
);

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>> &
    VariantProps<typeof labelVariants> & { variant?: "default" | "field" }
>(({ variant = "default", ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      labelVariants(),
      variant === "field" &&
        "group/field-label peer/field-label has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:rounded-md has-[>[data-slot=field]]:border flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 [&>[data-slot=field]]:p-4",
    )}
    {...withoutStyleOverrides(props)}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
