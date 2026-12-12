"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "~/lib/utils";

import { type ComponentProps, withoutStyleOverrides } from "./component-props";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Trigger>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Trigger>>
>((props, ref) => (
  <DialogPrimitive.Trigger {...withoutStyleOverrides(props)} ref={ref} />
));
DialogTrigger.displayName = "DialogTrigger";

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Close>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>>
>((props, ref) => (
  <DialogPrimitive.Close {...withoutStyleOverrides(props)} ref={ref} />
));
DialogClose.displayName = "DialogClose";

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>>
>((props, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className="fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
    {...withoutStyleOverrides(props)}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
  > & {
    variant?: "default" | "bare" | "flush";
  }
>(({ children, variant = "default", ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
        variant === "bare"
          ? "border-none bg-transparent p-0 duration-0"
          : "border bg-background shadow-lg duration-200",
        variant === "default" && "p-6",
        variant === "flush" && "overflow-hidden p-0",
      )}
      {...withoutStyleOverrides(props)}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className="flex flex-col space-y-1.5 text-center sm:text-left"
    {...withoutStyleOverrides(props)}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLDivElement>>) => (
  <div
    className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2"
    {...withoutStyleOverrides(props)}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
  > & {
    size?: "default" | "sm";
  }
>(({ size = "default", ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={
      size === "sm"
        ? "text-base font-normal"
        : "text-lg font-semibold leading-none tracking-tight"
    }
    {...withoutStyleOverrides(props)}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
  > & {
    visuallyHidden?: boolean;
  }
>(({ visuallyHidden, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={visuallyHidden ? "sr-only" : "text-sm text-muted-foreground"}
    {...withoutStyleOverrides(props)}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
