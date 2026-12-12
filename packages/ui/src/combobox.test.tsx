import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Combobox } from "./combobox";

const mint = { label: "Mint", value: "mint" };
const basil = { label: "Basil", value: "basil" };

test("removes only the chosen option and returns focus to the combobox", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(
    <Combobox
      aria-label="Herbs"
      options={[mint, basil]}
      selected={[mint, basil]}
      onChange={onChange}
    />,
  );

  const trigger = screen.getByRole("combobox", { name: "Herbs" });
  expect(trigger).toHaveAccessibleDescription("Selected: Mint, Basil");
  await user.click(screen.getByRole("button", { name: "Remove Mint" }));
  expect(onChange).toHaveBeenCalledWith([basil]);
  expect(trigger).toHaveFocus();
});

test("keeps disabled selections readable without removal buttons", () => {
  render(
    <Combobox disabled options={[mint]} selected={[mint]} onChange={vi.fn()} />,
  );

  const trigger = screen.getByRole("combobox");
  expect(trigger).toBeDisabled();
  expect(trigger).toHaveAccessibleDescription("Selected: Mint");
  expect(
    screen.queryByRole("button", { name: "Remove Mint" }),
  ).not.toBeInTheDocument();
});
