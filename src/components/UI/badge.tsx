import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        accent:
          "border-forked-accent/20 bg-forked-accent/10 text-forked-accent hover:bg-forked-accent/10",
        subtle:
          "border-forked-primary/20 bg-forked-primary/10 text-forked-primary hover:bg-forked-primary/10",
        outline: "text-foreground",
        selection: "bg-background text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type BadgeStyleProps = VariantProps<typeof badgeVariants>;

export type BadgeProps = ComponentProps<React.ComponentPropsWithoutRef<"div">> &
  BadgeStyleProps;

export function Badge({ variant, ...props }: BadgeProps) {
  return (
    <div
      {...withoutStyleOverrides(props)}
      className={badgeVariants({ variant })}
    />
  );
}

type BadgeButtonProps = ComponentProps<
  React.ComponentPropsWithoutRef<"button">
> &
  BadgeStyleProps;

export function BadgeButton({ variant, ...props }: BadgeButtonProps) {
  return (
    <button
      type="button"
      {...withoutStyleOverrides(props)}
      className={badgeVariants({ variant })}
    />
  );
}
