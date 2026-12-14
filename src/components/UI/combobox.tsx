"use client";

import * as React from "react";
import { cn } from "~/lib/utils";
import { Check, ChevronsUpDown, X } from "lucide-react";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { type ComponentProps } from "./component-props";
import { inputSizes, type InputSizeProps } from "./input-size";
import { Badge, BadgeButton } from "./badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";
import { Popover, PopoverContent } from "./popover";

export type OptionType = Record<"value" | "label", string>;

export type NewOptionType = OptionType & { isNew?: boolean };

type ComboboxProps = ComponentProps<{
  options: Record<"value" | "label", string>[];
  selected: Record<"value" | "label", string>[];
  onChange: (value: NewOptionType[]) => void;
  onBlur?: () => void;
  isMultiSelect?: boolean;
  allowsCustomValue?: boolean;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}> & InputSizeProps;

const normalizeLabel = (label: string) =>
  label.trim().replace(/\s+/g, " ").toLowerCase();

const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(
  (
    {
      options,
      selected,
      onChange,
      onBlur,
      isMultiSelect = true,
      allowsCustomValue = false,
      placeholder = "Select ...",
      disabled = false,
      size = "md",
      id,
      "aria-label": label = placeholder,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
    },
    ref,
  ) => {
    const selectionId = React.useId();
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    React.useImperativeHandle<
      HTMLButtonElement | null,
      HTMLButtonElement | null
    >(ref, () => triggerRef.current, []);
    const [open, setOpen] = React.useState(false);
    const [searchValue, setSearchValue] = React.useState("");

    const handleUnselect = (item: Record<"value" | "label", string>) => {
      onChange(selected.filter((i) => i.value !== item.value));
    };

    const availableOptions: NewOptionType[] = React.useMemo(() => {
      const label = searchValue.trim().replace(/\s+/g, " ");
      const query = normalizeLabel(label);
      const matches = options.filter((option) =>
        normalizeLabel(option.label).includes(query),
      );

      if (
        !allowsCustomValue ||
        !query ||
        matches.some((option) => normalizeLabel(option.label) === query)
      ) {
        return matches;
      }

      return [...matches, { label, value: query, isNew: true }];
    }, [options, searchValue, allowsCustomValue]);

    return (
      <Popover
        open={!disabled && open}
        onOpenChange={(nextOpen) => {
          if (!disabled) setOpen(nextOpen);
        }}
      >
        <div
          className={cn(
            "relative flex w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium",
            isMultiSelect ? inputSizes[size].minHeight : inputSizes[size].height,
            inputSizes[size].padding,
            !disabled && "hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <PopoverPrimitive.Trigger
            ref={triggerRef}
            role="combobox"
            id={id}
            aria-label={label}
            aria-labelledby={labelledBy}
            aria-describedby={
              selected.length
                ? [describedBy, selectionId].filter(Boolean).join(" ")
                : describedBy
            }
            className="absolute -inset-px rounded-md ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            disabled={disabled}
          />
          <div
            className={cn(
              "pointer-events-none relative flex min-w-0 items-center gap-1",
              isMultiSelect && "flex-wrap",
            )}
          >
            {isMultiSelect
              ? selected.map((item) =>
                  disabled ? (
                    <Badge variant="selection" key={item.value}>
                      {item.label}
                    </Badge>
                  ) : (
                    <div className="pointer-events-auto" key={item.value}>
                      <BadgeButton
                        variant="selection"
                        aria-label={`Remove ${item.label}`}
                        onClick={() => {
                          handleUnselect(item);
                          triggerRef.current?.focus();
                        }}
                      >
                        <span className="flex items-center gap-1">
                          {item.label}
                          <X
                            aria-hidden="true"
                            className="h-3 w-3 text-muted-foreground hover:text-foreground"
                          />
                        </span>
                      </BadgeButton>
                    </div>
                  ),
                )
              : selected.map((item) => (
                  <span key={item.value} className="truncate">
                    {item.label}
                  </span>
                ))}
            {selected.length === 0 && (
              <span className="truncate">{placeholder}</span>
            )}
          </div>
          {selected.length > 0 && (
            <span className="sr-only" id={selectionId}>
              Selected: {selected.map(({ label }) => label).join(", ")}
            </span>
          )}
          <ChevronsUpDown
            aria-hidden="true"
            className="pointer-events-none relative h-4 w-4 shrink-0 opacity-50"
          />
        </div>
        <PopoverContent
          variant="picker"
          collisionPadding={{ top: 200, bottom: 37 }}
        >
          <Command shouldFilter={false}>
            <CommandInput
              size={size}
              value={searchValue}
              onValueChange={setSearchValue}
              onBlur={onBlur}
              placeholder="Search ..."
            />
            <CommandList size="compact">
              <CommandEmpty>No item found.</CommandEmpty>
              <CommandGroup>
                {availableOptions.map((option) => (
                  <CommandItem
                    key={option.isNew ? `new-${option.value}` : option.value}
                    onSelect={() => {
                      onChange(
                        isMultiSelect
                          ? selected.some((item) => item.value === option.value)
                            ? selected.filter(
                                (item) => item.value !== option.value,
                              )
                            : [...selected, option]
                          : [option],
                      );
                      if (!isMultiSelect) {
                        setSearchValue("");
                        setOpen(false);
                      }
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selected.some((item) => item.value === option.value)
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />
                    {option.isNew ? `Create: ${option.label}` : option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  },
);

Combobox.displayName = "Combobox";

export { Combobox };
