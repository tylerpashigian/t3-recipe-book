import { expect, test } from "vitest";
import { getDisplayName } from "./display-name";
test("uses a public name or safe legacy username without revealing addresses", () => {
  expect(getDisplayName({ name: "  Sam ", username: "cook" })).toBe("Sam");
  expect(getDisplayName({ name: " ", username: "cook" })).toBe("cook");
  expect(
    getDisplayName({ name: "foo@example.test", username: "cook@example.test" }),
  ).toBe("Anonymous");
  expect(getDisplayName({})).toBe("Anonymous");
});
