export const inputSizes = {
  md: {
    height: "h-[var(--input-height)]",
    minHeight: "min-h-[var(--input-height)]",
    padding: "py-1.5",
  },
  sm: {
    height: "h-[var(--input-height-sm)]",
    minHeight: "min-h-[var(--input-height-sm)]",
    padding: "py-1",
  },
};

export type InputSizeProps = { size?: keyof typeof inputSizes };
