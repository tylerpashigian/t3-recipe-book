"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";

import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const Drawer = ({
  shouldScaleBackground = true,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) => (
  <DrawerPrimitive.Root
    shouldScaleBackground={shouldScaleBackground}
    {...props}
  />
);
Drawer.displayName = "Drawer";

const DrawerTrigger = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Trigger>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Trigger>>
>((props, ref) => (
  <DrawerPrimitive.Trigger {...withoutStyleOverrides(props)} ref={ref} />
));
DrawerTrigger.displayName = "DrawerTrigger";

const DrawerPortal = DrawerPrimitive.Portal;

const DrawerClose = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Close>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Close>>
>((props, ref) => (
  <DrawerPrimitive.Close {...withoutStyleOverrides(props)} ref={ref} />
));
DrawerClose.displayName = "DrawerClose";

const DrawerOverlay = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Overlay>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Overlay>>
>((props, ref) => (
  <DrawerPrimitive.Overlay
    ref={ref}
    className="fixed inset-0 z-50 bg-black/80"
    {...withoutStyleOverrides(props)}
  />
));
DrawerOverlay.displayName = DrawerPrimitive.Overlay.displayName;

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Content>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content>>
>(({ children, ...props }, ref) => (
  <DrawerPortal>
    <DrawerOverlay />
    <DrawerPrimitive.Content
      ref={ref}
      className="fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto max-h-[calc(100dvh-1rem)] flex-col rounded-t-[10px] border bg-background"
      {...withoutStyleOverrides(props)}
    >
      <div className="mx-auto mt-4 h-2 w-[100px] rounded-full bg-muted" />
      {children}
    </DrawerPrimitive.Content>
  </DrawerPortal>
));
DrawerContent.displayName = "DrawerContent";

const DrawerHeader = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className="grid shrink-0 gap-1.5 p-4 text-center sm:text-left"
    {...withoutStyleOverrides(props)}
  />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerFooter = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className="mt-auto flex flex-col gap-2 p-4"
    {...withoutStyleOverrides(props)}
  />
);
DrawerFooter.displayName = "DrawerFooter";

const DrawerTitle = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Title>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>>
>((props, ref) => (
  <DrawerPrimitive.Title
    ref={ref}
    className="text-lg font-semibold leading-none tracking-tight"
    {...withoutStyleOverrides(props)}
  />
));
DrawerTitle.displayName = DrawerPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Description>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>
  > & {
    visuallyHidden?: boolean;
  }
>(({ visuallyHidden, ...props }, ref) => (
  <DrawerPrimitive.Description
    ref={ref}
    className={visuallyHidden ? "sr-only" : "text-sm text-muted-foreground"}
    {...withoutStyleOverrides(props)}
  />
));
DrawerDescription.displayName = DrawerPrimitive.Description.displayName;

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
