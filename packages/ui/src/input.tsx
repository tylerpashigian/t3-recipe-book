import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";
import { inputSizes, type InputSizeProps } from "./input-size";
import { cn } from "./utils";

const inputVariants = cva(
  "flex w-full rounded-md bg-background px-4 text-base text-foreground md:text-sm file:border-0 file:bg-transparent file:text-base md:file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      hasLeadingIcon: { true: "pl-10" },
      variant: {
        default:
          "border border-input aria-invalid:border-red-600 aria-invalid:focus-visible:ring-red-600 ring-offset-background focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-2",
        unstyled: "border-none bg-transparent px-0 py-0 focus-visible:ring-0",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export type InputProps = ComponentProps<
  Omit<React.ComponentPropsWithoutRef<"input">, "size">
> &
  Pick<VariantProps<typeof inputVariants>, "variant"> &
  InputSizeProps & {
    leadingIcon?: React.ReactNode;
  };

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ variant, leadingIcon, size = "md", ...props }, ref) => {
    const input = (
      <input
        {...withoutStyleOverrides(props)}
        className={cn(
          inputSizes[size].padding,
          inputVariants({ variant, hasLeadingIcon: !!leadingIcon }),
          inputSizes[size].height,
        )}
        ref={ref}
      />
    );

    if (!leadingIcon) return input;

    return (
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground [&_svg]:h-4 [&_svg]:w-4"
        >
          {leadingIcon}
        </span>
        {input}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
