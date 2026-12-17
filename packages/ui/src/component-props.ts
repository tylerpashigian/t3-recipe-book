type StyleOverrides = {
  asChild?: never;
  class?: never;
  className?: never;
  color?: never;
  cols?: never;
  dangerouslySetInnerHTML?: never;
  height?: never;
  rows?: never;
  style?: never;
  width?: never;
};

export type ComponentProps<Props> = Omit<Props, keyof StyleOverrides> &
  StyleOverrides;

// Remove overrides before forwarding props, including values from JS or untyped spreads.
export function withoutStyleOverrides<Props extends StyleOverrides>({
  asChild: _asChild,
  class: _class,
  className: _className,
  color: _color,
  cols: _cols,
  dangerouslySetInnerHTML: _dangerouslySetInnerHTML,
  height: _height,
  rows: _rows,
  style: _style,
  width: _width,
  ...props
}: Props) {
  return props;
}
