import * as React from "react";

import { cn } from "~/lib/utils";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

type CardPartProps = ComponentProps<React.ComponentPropsWithoutRef<"div">>;

const cardVariants = {
  default: "bg-card text-card-foreground",
  surface: "border-border bg-forked-background text-card-foreground",
  raised: "border-border bg-forked-background text-card-foreground shadow-lg",
  interactive:
    "border-border bg-forked-background text-card-foreground transition-colors group-hover:border-forked-primary/40",
};

const Card = React.forwardRef<
  HTMLDivElement,
  CardPartProps & { variant?: keyof typeof cardVariants }
>(({ variant = "default", ...props }, ref) => (
  <div
    {...withoutStyleOverrides(props)}
    ref={ref}
    className={cn("rounded-lg border shadow-sm", cardVariants[variant])}
  />
));
Card.displayName = "Card";

const headerSizes = {
  default: "p-6",
  compact: "space-y-2 p-4 sm:p-5",
  flush: "p-0",
};

const CardHeader = React.forwardRef<
  HTMLDivElement,
  CardPartProps & {
    size?: keyof typeof headerSizes;
    align?: "start" | "center";
  }
>(({ size = "default", align = "start", ...props }, ref) => (
  <div
    {...withoutStyleOverrides(props)}
    ref={ref}
    className={cn(
      "flex flex-col space-y-1.5",
      headerSizes[size],
      align === "center" && "text-center",
    )}
  />
));
CardHeader.displayName = "CardHeader";

const titleSizes = {
  default: "text-2xl leading-none",
  lg: "text-xl leading-none",
  md: "text-lg leading-tight sm:text-xl",
  sm: "text-base leading-none",
};

const CardTitle = React.forwardRef<
  HTMLDivElement,
  CardPartProps & {
    size?: keyof typeof titleSizes;
    variant?: "default" | "interactive";
    truncate?: boolean;
  }
>(({ size = "default", variant = "default", truncate, ...props }, ref) => (
  <div
    {...withoutStyleOverrides(props)}
    ref={ref}
    className={cn(
      "font-semibold tracking-tight text-foreground",
      titleSizes[size],
      variant === "interactive" &&
        "transition-colors group-hover:text-forked-primary",
      truncate && "line-clamp-2",
    )}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLDivElement, CardPartProps>(
  (props, ref) => (
    <div
      {...withoutStyleOverrides(props)}
      ref={ref}
      className="text-sm text-muted-foreground"
    />
  ),
);
CardDescription.displayName = "CardDescription";

const contentSizes = {
  default: "p-6 pt-0",
  compact: "p-4 pt-0 sm:p-5 sm:pt-0",
  lg: "p-8",
};

const CardContent = React.forwardRef<
  HTMLDivElement,
  CardPartProps & { size?: keyof typeof contentSizes }
>(({ size = "default", ...props }, ref) => (
  <div
    {...withoutStyleOverrides(props)}
    ref={ref}
    className={contentSizes[size]}
  />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, CardPartProps>(
  (props, ref) => (
    <div
      {...withoutStyleOverrides(props)}
      ref={ref}
      className="flex items-center p-6 pt-0"
    />
  ),
);
CardFooter.displayName = "CardFooter";

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
};
