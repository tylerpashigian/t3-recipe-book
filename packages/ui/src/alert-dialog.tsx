"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";

import { cn } from "./utils";
import { buttonClasses } from "./button-styles";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const AlertDialog = AlertDialogPrimitive.Root;

const AlertDialogTrigger = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Trigger>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Trigger>
  >
>((props, ref) => (
  <AlertDialogPrimitive.Trigger {...withoutStyleOverrides(props)} ref={ref} />
));
AlertDialogTrigger.displayName = "AlertDialogTrigger";

const AlertDialogPortal = AlertDialogPrimitive.Portal;

type Backdrop = "dimmed" | "opaque";

const AlertDialogOverlay = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Overlay>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay>
  > & { backdrop?: Backdrop }
>(({ backdrop = "dimmed", ...props }, ref) => (
  <AlertDialogPrimitive.Overlay
    className={
      backdrop === "opaque"
        ? "bg-background fixed inset-0 z-50"
        : "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
    }
    {...withoutStyleOverrides(props)}
    ref={ref}
  />
));
AlertDialogOverlay.displayName = AlertDialogPrimitive.Overlay.displayName;

const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Content>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content>
  > & { variant?: "default" | "responsive"; backdrop?: Backdrop }
>(({ variant = "default", backdrop, ...props }, ref) => (
  <AlertDialogPortal>
    <AlertDialogOverlay backdrop={backdrop} />
    <AlertDialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
        variant === "responsive" &&
          "max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl motion-reduce:animate-none sm:max-w-md sm:rounded-xl",
      )}
      {...withoutStyleOverrides(props)}
    />
  </AlertDialogPortal>
));
AlertDialogContent.displayName = AlertDialogPrimitive.Content.displayName;

const AlertDialogHeader = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className={"flex flex-col space-y-2 text-left"}
    {...withoutStyleOverrides(props)}
  />
);
AlertDialogHeader.displayName = "AlertDialogHeader";

const AlertDialogFooter = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className={"flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"}
    {...withoutStyleOverrides(props)}
  />
);
AlertDialogFooter.displayName = "AlertDialogFooter";

const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Title>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>
  >
>(({ ...props }, ref) => (
  <AlertDialogPrimitive.Title
    ref={ref}
    className={"text-lg font-semibold"}
    {...withoutStyleOverrides(props)}
  />
));
AlertDialogTitle.displayName = AlertDialogPrimitive.Title.displayName;

const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Description>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>
  >
>(({ ...props }, ref) => (
  <AlertDialogPrimitive.Description
    ref={ref}
    className={"text-sm text-muted-foreground"}
    {...withoutStyleOverrides(props)}
  />
));
AlertDialogDescription.displayName =
  AlertDialogPrimitive.Description.displayName;

const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Action>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action>
  >
>(({ ...props }, ref) => (
  <AlertDialogPrimitive.Action
    ref={ref}
    className={buttonClasses()}
    {...withoutStyleOverrides(props)}
  />
));
AlertDialogAction.displayName = AlertDialogPrimitive.Action.displayName;

const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Cancel>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel>
  >
>(({ ...props }, ref) => (
  <AlertDialogPrimitive.Cancel
    ref={ref}
    className={cn(buttonClasses({ variant: "outline" }))}
    {...withoutStyleOverrides(props)}
  />
));
AlertDialogCancel.displayName = AlertDialogPrimitive.Cancel.displayName;

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
