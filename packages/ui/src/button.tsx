import * as React from "react";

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

type LinkProps = React.ComponentPropsWithoutRef<"a"> & { href: string };
type ButtonLinkProps = ComponentProps<LinkProps> & ButtonStyleProps;

export function createButtonLink(
  renderLink: (
    props: LinkProps,
    ref: React.ForwardedRef<HTMLAnchorElement>,
  ) => React.ReactElement,
) {
  const ButtonLink = React.forwardRef<HTMLAnchorElement, ButtonLinkProps>(
    ({ variant, size, fullWidth, wrap, ...props }, ref) =>
      renderLink(
        {
          ...withoutStyleOverrides(props),
          className: buttonClasses({ variant, size, fullWidth, wrap }),
        },
        ref,
      ),
  );
  ButtonLink.displayName = "ButtonLink";
  return ButtonLink;
}

export { Button };
