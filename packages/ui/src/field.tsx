import { useMemo } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";
import { Label } from "./label";
import { Separator } from "./separator";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

function FieldSet({
  ...props
}: ComponentProps<React.ComponentProps<"fieldset">>) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn(
        "flex min-w-0 flex-col gap-6",
        "has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldLegend({
  variant = "legend",
  ...props
}: ComponentProps<React.ComponentProps<"legend">> & {
  variant?: "legend" | "label";
}) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-3 font-medium",
        "data-[variant=legend]:text-base",
        "data-[variant=label]:text-sm",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldGroup({
  compact = false,
  ...props
}: ComponentProps<React.ComponentProps<"div">> & { compact?: boolean }) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-7 data-[slot=checkbox-group]:gap-3 [&>[data-slot=field-group]]:gap-4",
        compact &&
          "gap-4 [&>[data-slot=field]]:gap-2 [&_[data-slot=field-label]]:font-bold [&_[data-slot=field-label]]:leading-5",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

const fieldVariants = cva(
  "group/field data-[invalid=true]:text-destructive flex w-full gap-3",
  {
    variants: {
      orientation: {
        vertical: ["flex-col [&>*]:w-full [&>.sr-only]:w-auto"],
        horizontal: [
          "flex-row items-center",
          "[&>[data-slot=field-label]]:flex-auto",
          "has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px has-[>[data-slot=field-content]]:items-start",
        ],
        responsive: [
          "@md/field-group:flex-row @md/field-group:items-center @md/field-group:[&>*]:w-auto flex-col [&>*]:w-full [&>.sr-only]:w-auto",
          "@md/field-group:[&>[data-slot=field-label]]:flex-auto",
          "@md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
        ],
      },
    },
    defaultVariants: {
      orientation: "vertical",
    },
  },
);

function Field({
  orientation = "vertical",
  ...props
}: ComponentProps<React.ComponentProps<"div">> &
  VariantProps<typeof fieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={fieldVariants({ orientation })}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldContent({
  ...props
}: ComponentProps<React.ComponentProps<"div">>) {
  return (
    <div
      data-slot="field-content"
      className={cn(
        "group/field-content flex flex-1 flex-col gap-1.5 leading-snug",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldLabel(props: ComponentProps<React.ComponentProps<typeof Label>>) {
  return (
    <Label
      {...withoutStyleOverrides(props)}
      variant="field"
      data-slot="field-label"
    />
  );
}

function FieldTitle({ ...props }: ComponentProps<React.ComponentProps<"div">>) {
  return (
    <div
      data-slot="field-label"
      className={cn(
        "flex w-fit items-center gap-2 text-sm font-medium leading-snug group-data-[disabled=true]/field:opacity-50",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldDescription({
  ...props
}: ComponentProps<React.ComponentProps<"p">>) {
  return (
    <p
      data-slot="field-description"
      className={cn(
        "group-has-[[data-orientation=horizontal]]/field:text-balance text-sm font-normal leading-normal text-muted-foreground",
        "nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:-mt-1.5",
        "[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4",
      )}
      {...withoutStyleOverrides(props)}
    />
  );
}

function FieldSeparator({
  children,
  ...props
}: ComponentProps<React.ComponentProps<"div">> & {
  children?: React.ReactNode;
}) {
  return (
    <div
      data-slot="field-separator"
      data-content={!!children}
      className={cn(
        "relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2",
      )}
      {...withoutStyleOverrides(props)}
    >
      <div className="absolute inset-0 top-1/2">
        <Separator />
      </div>
      {children && (
        <span
          className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      )}
    </div>
  );
}

function FieldError({
  children,
  errors,
  ...props
}: ComponentProps<React.ComponentProps<"div">> & {
  errors?: Array<{ message?: string } | undefined>;
}) {
  const content = useMemo(() => {
    if (children) {
      return children;
    }

    if (!errors) {
      return null;
    }

    if (errors?.length === 1 && errors[0]?.message) {
      return errors[0].message;
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {errors.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>,
        )}
      </ul>
    );
  }, [children, errors]);

  if (!content) {
    return null;
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={"text-sm font-normal text-destructive"}
      {...withoutStyleOverrides(props)}
    >
      {content}
    </div>
  );
}

export {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldTitle,
};
