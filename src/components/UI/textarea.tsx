import * as React from "react";
import { cn } from "~/lib/utils";

import { type ComponentProps, withoutStyleOverrides } from "./component-props";

export type TextareaProps = ComponentProps<
  React.ComponentPropsWithoutRef<"textarea">
> & {
  size?: "default" | "lg";
};

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ size = "default", ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red-400 md:text-sm",
          size === "lg" && "px-4 py-3 text-foreground",
        )}
        ref={ref}
        {...withoutStyleOverrides(props)}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
