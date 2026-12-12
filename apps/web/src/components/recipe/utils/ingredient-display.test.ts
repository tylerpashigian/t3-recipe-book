import { expect, test } from "vitest";
import { formatIngredientAmount } from "./ingredient-display";

test("scales a fractional amount and trims the unit", () => {
  expect(formatIngredientAmount({ quantity: 0.75, unit: " cups " }, 2)).toBe(
    "1 1/2 cups",
  );
});

test("formats a scaled amount without a unit", () => {
  expect(formatIngredientAmount({ quantity: 1, unit: " " }, 0.5)).toBe("1/2");
});

test.each([null, undefined, 0])(
  "hides unspecified quantities (%s) even when a unit is present",
  (quantity) => {
    expect(formatIngredientAmount({ quantity, unit: "tsp" }, 2)).toBeNull();
  },
);
