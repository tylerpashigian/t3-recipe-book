import { useId, useState } from "react";

import { ingredientUnits } from "~/utils/ingredient-units";
import { BadgeButton } from "@forked/ui/badge";
import { Input } from "@forked/ui/input";

const IngredientUnitField = ({
  value,
  onChange,
  onBlur,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  onBlur: () => void;
}) => {
  const fieldId = useId();
  const [isCustomUnit, setIsCustomUnit] = useState(
    () => value !== null && !ingredientUnits.includes(value),
  );
  const hasEmptyCustomUnit = isCustomUnit && !value?.trim();

  return (
    <div className="flex flex-col gap-2">
      <p id={`${fieldId}-unit-label`}>Unit</p>
      <div
        className="flex flex-wrap gap-2 p-1"
        role="group"
        aria-labelledby={`${fieldId}-unit-label`}
      >
        <BadgeButton
          type="button"
          aria-pressed={!isCustomUnit && !value}
          variant={!isCustomUnit && !value ? "default" : "outline"}
          onClick={() => {
            setIsCustomUnit(false);
            onChange(null);
          }}
        >
          No unit
        </BadgeButton>
        {ingredientUnits.map((unit) => (
          <BadgeButton
            type="button"
            key={unit}
            aria-pressed={!isCustomUnit && unit === value}
            variant={!isCustomUnit && unit === value ? "default" : "outline"}
            onClick={() => {
              setIsCustomUnit(false);
              onChange(unit);
            }}
          >
            {unit}
          </BadgeButton>
        ))}
        <BadgeButton
          type="button"
          aria-pressed={isCustomUnit}
          variant={isCustomUnit ? "default" : "outline"}
          onClick={() => {
            if (!isCustomUnit) {
              setIsCustomUnit(true);
              onChange("");
            }
          }}
        >
          custom
        </BadgeButton>
      </div>
      {isCustomUnit ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${fieldId}-custom-unit`}>Custom unit</label>
          <Input
            size="sm"
            id={`${fieldId}-custom-unit`}
            value={value ?? ""}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            placeholder="e.g. sprigs, jars, or bunches"
            aria-invalid={hasEmptyCustomUnit}
            aria-describedby={
              hasEmptyCustomUnit ? `${fieldId}-unit-error` : undefined
            }
          />
          {hasEmptyCustomUnit ? (
            <p
              id={`${fieldId}-unit-error`}
              className="text-sm text-destructive"
            >
              Please enter a custom unit.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default IngredientUnitField;
