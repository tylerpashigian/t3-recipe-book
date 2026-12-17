import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "~/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-forked-primary hover:bg-forked-primary/90 text-primary-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        "primary-outline":
          "border border-forked-primary text-forked-primary hover:bg-accent",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        accent: "text-forked-primary hover:bg-accent",
        link: "text-primary underline-offset-4 hover:underline",
      },
      fullWidth: { true: "w-full" },
      wrap: { true: "whitespace-normal" },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        full: "h-10 px-4 py-2 w-full",
        icon: "h-10 w-10",
        compact: "gap-1 px-1",
        dense: "h-10 px-2",
      },
    },
    compoundVariants: [
      {
        size: "sm",
        wrap: true,
        class: "h-auto min-h-9 max-w-full py-1.5",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonStyleProps = VariantProps<typeof buttonVariants>;

export function buttonClasses({
  variant,
  size,
  fullWidth,
  wrap,
}: ButtonStyleProps = {}) {
  return cn(buttonVariants({ variant, size, fullWidth, wrap }));
}
