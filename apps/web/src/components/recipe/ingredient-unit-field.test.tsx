import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import IngredientUnitField from "./ingredient-unit-field";

function Field({ initialUnit = null }: { initialUnit?: string | null }) {
  const [unit, setUnit] = useState(initialUnit);
  return (
    <IngredientUnitField value={unit} onChange={setUnit} onBlur={vi.fn()} />
  );
}

test("requires a nonblank custom unit", async () => {
  const user = userEvent.setup();
  render(<Field />);
  await user.click(screen.getByRole("button", { name: "custom" }));
  const input = screen.getByRole("textbox", { name: "Custom unit" });
  await user.type(input, " ");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Please enter a custom unit.");
  await user.type(input, "sprigs");
  expect(input).toBeValid();
  expect(input).not.toHaveAccessibleDescription();
});

test("restores a saved custom unit and lets the user replace and clear it", async () => {
  const user = userEvent.setup();
  render(<Field initialUnit="sprigs" />);
  const input = screen.getByRole("textbox", { name: "Custom unit" });
  expect(input).toHaveValue("sprigs");
  await user.click(screen.getByRole("button", { name: "cups" }));
  expect(input).not.toBeInTheDocument();
  expect(screen.getByRole("button", { pressed: true })).toHaveTextContent(
    "cups",
  );
  await user.click(screen.getByRole("button", { name: "No unit" }));
  expect(screen.getByRole("button", { pressed: true })).toHaveTextContent(
    "No unit",
  );
});
