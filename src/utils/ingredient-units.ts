const ingredientUnitAliases = {
  cups: ["cup"],
  tbsp: ["tablespoon", "tablespoons", "tbsps"],
  tsp: ["teaspoon", "teaspoons", "tsps"],
  liter: ["l", "liters", "litre", "litres"],
  milliliter: ["ml", "milliliters", "millilitre", "millilitres"],
  "fluid ounce": ["fl oz", "fluid ounces"],
  pint: ["pt", "pints"],
  quart: ["qt", "quarts"],
  gallon: ["gal", "gallons"],
  gram: ["g", "grams"],
  kilogram: ["kg", "kilograms"],
  ounce: ["oz", "ounces"],
  pound: ["lb", "lbs", "pounds"],
  cloves: ["clove"],
  dash: ["dashes"],
  pinch: ["pinches"],
  drop: ["drops"],
  stick: ["sticks"],
};

export const ingredientUnits = Object.keys(ingredientUnitAliases);

const unitsByAlias = new Map(
  Object.entries(ingredientUnitAliases).flatMap(([unit, aliases]) =>
    [unit, ...aliases].map((alias) => [alias, unit] as const),
  ),
);

export function normalizeIngredientUnit(value: string | null | undefined) {
  const unit = value?.trim();
  if (!unit) return null;

  const key = unit
    .toLowerCase()
    .replace(/\.(?=\s|$)/g, "")
    .replace(/\s+/g, " ");
  return unitsByAlias.get(key) ?? unit;
}
