import { expect, test } from "vitest";

import { extractRecipeSource } from "./extract-recipe-source";

function page(ingredientList: string[], content: string) {
  const metadata = {
    "@type": "Recipe",
    name: "Recipe",
    description: "Description",
    recipeIngredient: ingredientList,
    recipeInstructions: ["Cook."],
  };
  return `<script type="application/ld+json">${JSON.stringify(
    metadata,
  )}</script>
    <article>${content}</article>`;
}

test("preserves visible headings with matching structured ingredient lines", () => {
  const result = extractRecipeSource(
    page(
      ["1 tsp salt", "2 tsp salt", "1 cup flour"],
      `<h1>Recipe</h1><h2>Ingredients</h2>
       <h3>Dough</h3><ul><li>1 tsp salt</li></ul>
       <h3>Sauce</h3><ul><li>2 tsp salt</li><li>1 cup flour</li></ul>`,
    ),
  );
  expect(
    result.ingredients.map(({ text, section }) => ({ text, section })),
  ).toStrictEqual([
    { text: "1 tsp salt", section: "Dough" },
    { text: "2 tsp salt", section: "Sauce" },
    { text: "1 cup flour", section: "Sauce" },
  ]);
});

test("keeps ungrouped lines without using the recipe or Ingredients heading", () => {
  const result = extractRecipeSource(
    page(
      ["1 tsp salt", "2 cups flour"],
      `<h1>Recipe</h1><h2>Ingredients</h2><ul><li>1 tsp salt</li></ul>
       <h3>Dough</h3><ul><li>2 cups flour</li></ul>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    null,
    "Dough",
  ]);
});

test("avoids assigning headings outside an ingredient block or when blocks disagree", () => {
  const ingredients = ["1 tsp salt", "2 cups flour"];
  const incomplete = extractRecipeSource(
    page(ingredients, "<h3>Dough</h3><ul><li>1 tsp salt</li></ul>"),
  );
  const ambiguous = extractRecipeSource(
    page(
      ingredients,
      `<section><h2>Ingredients</h2><h3>Dough</h3><ul><li>1 tsp salt</li><li>2 cups flour</li></ul></section>
       <section><h2>Ingredients</h2><h3>Sauce</h3><ul><li>1 tsp salt</li><li>2 cups flour</li></ul></section>`,
    ),
  );
  for (const source of [incomplete, ambiguous]) {
    expect(source.ingredients.map(({ section }) => section)).toStrictEqual([
      null,
      null,
    ]);
  }
});

test("keeps an unrelated heading out of a flat ingredient list", () => {
  const result = extractRecipeSource(
    page(
      ["1 egg"],
      `<section><h2>Equipment</h2><ul><li>Mixing bowl</li></ul></section>
      <section><ul><li>1 egg</li></ul></section>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    null,
  ]);
});

test("preserves decimal separators and mixed-fraction boundaries when matching rows", () => {
  const result = extractRecipeSource(
    page(
      ["1,5 g salt", "15 g salt", "1½ tsp sugar", "11/2 tsp sugar"],
      `<h2>Ingredients</h2>
       <h3>Dough</h3><ul><li>15 g salt</li><li>11/2 tsp sugar</li></ul>
       <h3>Sauce</h3><ul><li>1,5 g salt</li><li>1 1/2 tsp sugar</li></ul>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Sauce",
    "Dough",
    "Sauce",
    "Dough",
  ]);
});

test("retains recipe-card groups when they match structured metadata", () => {
  const result = extractRecipeSource(
    page(
      ["1 tsp salt", "2 cups flour"],
      `<div class="wprm-recipe-container">
        <div class="wprm-recipe-ingredient-group"><h3 class="wprm-recipe-group-name">Dough</h3>
          <ul><li class="wprm-recipe-ingredient">1 tsp salt</li><li class="wprm-recipe-ingredient">2 cups flour</li></ul>
        </div></div>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Dough",
    "Dough",
  ]);
});

test("reads paragraph labels inside an ingredient sidebar", () => {
  const result = extractRecipeSource(
    page(
      ["1 cup milk", "2 cups flour", "1/2 cup milk", "3 cups flour"],
      `<aside class="recipe__ingredients">
        <h2>Ingredients</h2>
        <div class="ingredients-list">
          <div class="ingredient-section">
            <p>Starter*</p><ul><li>1 cup milk</li><li>2 cups flour</li></ul>
            <div class="ingredient-section__footnote">*See notes.</div>
          </div>
          <div class="ingredient-section">
            <p>Dough</p><ul><li>1/2 cup milk</li><li>3 cups flour</li></ul>
          </div>
        </div>
      </aside>`,
    ),
  );

  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Starter",
    "Starter",
    "Dough",
    "Dough",
  ]);
});

test("joins split quantities and keeps identical lines in distinct ingredient groups", () => {
  const result = extractRecipeSource(
    page(
      ["½ cup flour", "Salt and pepper", "1 cup flour", "Salt and pepper"],
      `<div data-testid="IngredientList">
        <h2>Ingredients</h2>
        <div>
          <h3>Sauce</h3>
          <p class="Amount-example">½</p><div class="Description-example">cup flour</div>
          <p class="Amount-example"></p><div class="Description-example">Salt and pepper</div>
          <h3>Coating</h3>
          <p class="Amount-example">1</p><div class="Description-example">cup flour</div>
          <p class="Amount-example"></p><div class="Description-example">Salt and pepper</div>
        </div>
      </div>
      <h2>Preparation</h2><h3>Coating</h3><ol><li>Mix.</li></ol>`,
    ),
  );

  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Sauce",
    "Sauce",
    "Coating",
    "Coating",
  ]);
});

test("associates each structured ingredient list with its preceding paragraph label", () => {
  const result = extractRecipeSource(
    page(
      [
        "1 tsp oil",
        "Salt and pepper",
        "1 cup rice",
        "Salt and pepper",
        "Lime wedges",
      ],
      `<div class="mm-recipes-structured-ingredients">
        <ul class="mm-recipes-structured-ingredients__list"><li>Unrelated ingredient</li></ul>
      </div>
      <div class="mm-recipes-structured-ingredients">
        <h2>Ingredients</h2>
        <p class="mm-recipes-structured-ingredients__list-heading">For the vegetables:</p>
        <ul class="mm-recipes-structured-ingredients__list"><li>1 tsp oil</li><li>Salt and pepper</li></ul>
        <p class="mm-recipes-structured-ingredients__list-heading">For the rice:</p>
        <ul class="mm-recipes-structured-ingredients__list"><li>1 cup rice</li><li>Salt and pepper</li></ul>
        <div>Serving suggestion</div>
        <ul class="mm-recipes-structured-ingredients__list"><li>Lime wedges</li></ul>
      </div>
      <h2>Directions</h2><ol><li>Cook the rice.</li></ol>`,
    ),
  );

  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "For the vegetables:",
    "For the vegetables:",
    "For the rice:",
    "For the rice:",
    null,
  ]);
});

test("groups ingredient checkboxes and skips the select-all row", () => {
  const ingredients = [
    "4 cups oil",
    "1 cup flour",
    "1/2 cup oil",
    "3 cups mix",
  ];
  const result = extractRecipeSource(
    page(
      ingredients,
      `<section class="o-Ingredients">
      <div class="o-Ingredients__m-Body">
        <p class="o-Ingredients__a-Ingredient o-Ingredients__a-Ingredient--SelectAll">Deselect All</p>
        <h3 class="o-Ingredients__a-SubHeadline">Frying</h3>
        <p class="o-Ingredients__a-Ingredient"><label><input type="checkbox">4 cups oil</label></p>
        <p class="o-Ingredients__a-Ingredient"><label><input type="checkbox">1 cup flour</label></p>
        <h3 class="o-Ingredients__a-SubHeadline">Batter</h3>
        <p class="o-Ingredients__a-Ingredient"><label><input type="checkbox">1/2 cup oil</label></p>
        <p class="o-Ingredients__a-Ingredient"><label><input type="checkbox">3 cups mix</label></p>
      </div>
    </section>`,
    ),
  );
  expect(result.ingredients.map(({ text }) => text)).toStrictEqual(ingredients);
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Frying",
    "Frying",
    "Batter",
    "Batter",
  ]);
});

test("matches recipe-card checkboxes and structured note punctuation", () => {
  const result = extractRecipeSource(
    page(
      [
        "1 cup parsley leaves (, tightly packed)",
        "0 - 2 tsp red pepper flakes ((optional - adjust to taste))",
        "700g / 1.4lb flat iron, flank, skirt steak (or other steak of choice, at room temperature (Note 3))",
        "Salt and pepper",
      ],
      `<div class="wprm-recipe-container">
        <div class="wprm-recipe-ingredient-group">
          <h3 class="wprm-recipe-group-name">Chimichurri Sauce</h3>
          <ul><li class="wprm-recipe-ingredient">▢ 1 cup parsley leaves , tightly packed</li>
          <li class="wprm-recipe-ingredient">▢ 0 – 2 tsp red pepper flakes (optional – adjust to taste)</li></ul>
        </div>
        <div class="wprm-recipe-ingredient-group">
          <h3 class="wprm-recipe-group-name">Steak</h3>
          <ul><li class="wprm-recipe-ingredient">▢ 700g / 1.4lb flat iron, flank, skirt steak or other steak of choice, at room temperature (Note 3)</li>
          <li class="wprm-recipe-ingredient">▢ Salt and pepper</li></ul>
        </div>
       </div>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Chimichurri Sauce",
    "Chimichurri Sauce",
    "Steak",
    "Steak",
  ]);
  expect(result.ingredients[0]?.text).toBe(
    "1 cup parsley leaves (, tightly packed)",
  );
});

test("keeps unambiguous section assignments when some ingredient wording differs", () => {
  const result = extractRecipeSource(
    page(
      ["1 tsp salt", "1 cup plain flour", "2 tsp salt", "Fresh pepper"],
      `<h2>Ingredients</h2><h3>Batter</h3>
       <ul><li>1 tsp salt</li><li>1 cup all-purpose flour</li></ul>
       <h3>Sauce</h3><ul><li>2 tsp salt</li></ul>
       <div><h2>Directions</h2><h3>Finish</h3><ul><li>Fresh pepper</li></ul></div>`,
    ),
  );
  expect(result.ingredients.map(({ section }) => section)).toStrictEqual([
    "Batter",
    null,
    "Sauce",
    null,
  ]);
});
