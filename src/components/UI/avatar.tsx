"use client";

import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";

import { cn } from "~/lib/utils";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
  > & {
    size?: "default" | "lg";
    variant?: "default" | "framed";
  }
>(({ size = "default", variant = "default", ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      "relative flex shrink-0 overflow-hidden rounded-full",
      size === "lg" ? "h-24 w-24" : "h-10 w-10",
      variant === "framed" && "border-4 border-white dark:border-gray-900",
    )}
    {...withoutStyleOverrides(props)}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>>
>((props, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className="aspect-square h-full w-full"
    {...withoutStyleOverrides(props)}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
  >
>((props, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className="flex h-full w-full items-center justify-center rounded-full bg-muted"
    {...withoutStyleOverrides(props)}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export { Avatar, AvatarImage, AvatarFallback };
