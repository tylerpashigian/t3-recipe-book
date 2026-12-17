import * as React from "react";
import Link from "next/link";

import { type ButtonStyleProps, buttonClasses } from "./button-styles";
import { type ComponentProps, withoutStyleOverrides } from "./component-props";

export type ButtonProps = ComponentProps<
  React.ComponentPropsWithoutRef<"button">
> &
  ButtonStyleProps;

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, fullWidth, wrap, ...props }, ref) => (
    <button
      {...withoutStyleOverrides(props)}
      ref={ref}
      className={buttonClasses({ variant, size, fullWidth, wrap })}
    />
  ),
);
Button.displayName = "Button";

type ButtonLinkProps = ComponentProps<
  Omit<React.ComponentPropsWithoutRef<typeof Link>, "legacyBehavior">
> &
  ButtonStyleProps & { legacyBehavior?: never };

const ButtonLink = React.forwardRef<HTMLAnchorElement, ButtonLinkProps>(
  ({ variant, size, fullWidth, wrap, ...props }, ref) => (
    <Link
      {...withoutStyleOverrides(props)}
      legacyBehavior={false}
      ref={ref}
      className={buttonClasses({ variant, size, fullWidth, wrap })}
    />
  ),
);
ButtonLink.displayName = "ButtonLink";

export { Button, ButtonLink };
