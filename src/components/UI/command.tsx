"use client";

import * as React from "react";
import { type DialogProps } from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";

import { type ComponentProps, withoutStyleOverrides } from "./component-props";
import { inputSizes, type InputSizeProps } from "./input-size";
import { Dialog, DialogContent, DialogTitle } from "./dialog";
import { cn } from "~/lib/utils";

const Command = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof CommandPrimitive>> & {
    variant?: "default" | "dialog";
  }
>(({ variant = "default", ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      "flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground",
      variant === "dialog" &&
        "[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5",
    )}
    {...withoutStyleOverrides(props)}
  />
));
Command.displayName = CommandPrimitive.displayName;

type CommandDialogProps = DialogProps & { title: string };

const CommandDialog = ({ children, title, ...props }: CommandDialogProps) => {
  return (
    <Dialog {...props}>
      <DialogContent variant="flush" aria-describedby={undefined}>
        <div className="sr-only">
          <DialogTitle>{title}</DialogTitle>
        </div>
        <Command variant="dialog">{children}</Command>
      </DialogContent>
    </Dialog>
  );
};

const CommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  ComponentProps<
    Omit<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>, "size">
  > & InputSizeProps
>(({ size = "md", ...props }, ref) => (
  <div
    className="relative flex items-center px-3 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b"
    cmdk-input-wrapper=""
  >
    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        "flex w-full rounded-md bg-transparent text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        inputSizes[size].height,
        inputSizes[size].padding,
      )}
      {...withoutStyleOverrides(props)}
    />
  </div>
));

CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
  > & {
    size?: "default" | "compact";
  }
>(({ size = "default", ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn(
      "overflow-y-auto overflow-x-hidden",
      size === "compact" ? "max-h-64" : "max-h-[300px]",
    )}
    {...withoutStyleOverrides(props)}
  />
));

CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Empty>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>>
>((props, ref) => (
  <CommandPrimitive.Empty
    ref={ref}
    className="py-6 text-center text-sm"
    {...withoutStyleOverrides(props)}
  />
));

CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Group>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>>
>((props, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className="overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
    {...withoutStyleOverrides(props)}
  />
));

CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandSeparator = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Separator>,
  ComponentProps<
    React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>
  >
>((props, ref) => (
  <CommandPrimitive.Separator
    ref={ref}
    className="-mx-1 h-px bg-border"
    {...withoutStyleOverrides(props)}
  />
));
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

const CommandItem = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Item>,
  ComponentProps<React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>>
>((props, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50"
    {...withoutStyleOverrides(props)}
  />
));

CommandItem.displayName = CommandPrimitive.Item.displayName;

const CommandShortcut = ({
  ...props
}: ComponentProps<React.HTMLAttributes<HTMLSpanElement>>) => {
  return (
    <span
      className="ml-auto text-xs tracking-widest text-muted-foreground"
      {...withoutStyleOverrides(props)}
    />
  );
};
CommandShortcut.displayName = "CommandShortcut";

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
