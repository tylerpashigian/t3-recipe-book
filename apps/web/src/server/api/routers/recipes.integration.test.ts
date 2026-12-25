import { expect, test } from "vitest";
import { createCaller } from "~/server/api/root";
import { prisma } from "~/server/db";

function recipesAs(userId?: string) {
  return createCaller({
    prisma,
    headers: new Headers(),
    session: userId
      ? {
          user: { id: userId },
          expires: new Date(Date.now() + 60000).toISOString(),
        }
      : null,
  }).recipes;
}

function recipeInput(authorId: string) {
  return {
    name: "Mint tea",
    authorId,
    description: "Serve hot",
    categories: [],
    ingredientSections: [{ id: "tea", name: "Tea", order: 0 }],
    ingredients: [
      {
        sectionId: "tea",
        newIngredientName: "Mint",
        quantity: 2,
        unit: "sprigs",
        notes: " washed ",
      },
    ],
    instructionSections: [
      { name: "Brew", order: 4, steps: [{ content: "Steep", order: 9 }] },
    ],
  };
}

async function createTea() {
  const { id: authorId } = await prisma.user.create({ data: { name: "Sam" } });
  const author = recipesAs(authorId);
  const input = recipeInput(authorId);
  const { recipe } = await author.create(input);
  return { author, input, id: recipe.id };
}

test("requires a session to create a recipe", async () => {
  await expect(recipesAs().create(recipeInput("author"))).rejects.toMatchObject(
    { code: "UNAUTHORIZED" },
  );
});

test("persists ingredients and ordered instructions for public readers", async () => {
  const { id, input } = await createTea();
  await expect(recipesAs().getDetails({ id })).resolves.toMatchObject({
    author: { id: input.authorId },
    recipe: {
      name: "Mint tea",
      ingredients: [{ ingredient: { name: "mint" }, notes: "washed" }],
      instructionSections: [
        { order: 0, steps: [{ content: "Steep", order: 0 }] },
      ],
    },
  });
});

test("rolls back both recipe and catalog writes when a section is invalid", async () => {
  const { id } = await prisma.user.create({ data: { name: "Sam" } });
  const input = recipeInput(id);
  await expect(
    recipesAs(id).create({
      ...input,
      ingredients: input.ingredients.map((line) => ({
        ...line,
        sectionId: "missing",
      })),
    }),
  ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  expect(await prisma.recipe.count()).toBe(0);
  expect(await prisma.ingredient.count()).toBe(0);
});

test("replaces ingredient lines when the author updates a recipe", async () => {
  const { author, input, id } = await createTea();
  await author.update({
    ...input,
    id,
    name: "Ginger tea",
    ingredients: input.ingredients.map((line) => ({
      ...line,
      newIngredientName: "Ginger",
    })),
  });
  await expect(recipesAs().getDetails({ id })).resolves.toMatchObject({
    recipe: {
      name: "Ginger tea",
      ingredients: [{ ingredient: { name: "ginger" } }],
    },
  });
});

test("rejects another user's edit and preserves the stored recipe", async () => {
  const { input, id } = await createTea();
  const other = await prisma.user.create({ data: { name: "Lee" } });
  await expect(
    recipesAs(other.id).update({ ...input, id, name: "Edited" }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(recipesAs().getDetails({ id })).resolves.toMatchObject({
    recipe: { name: input.name },
  });
});

test("only the stored author can delete a recipe", async () => {
  const { author, id } = await createTea();
  const other = await prisma.user.create({ data: { name: "Lee" } });
  await expect(recipesAs(other.id).delete({ id })).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await author.delete({ id });
  expect(await prisma.recipe.findUnique({ where: { id } })).toBeNull();
});

test("searches case-insensitively and requires every selected ingredient", async () => {
  const { author, input } = await createTea();
  const ingredients = [
    ...input.ingredients,
    { sectionId: "tea", newIngredientName: "Ice", quantity: null, unit: null },
  ];
  const { recipe } = await author.create({
    ...input,
    name: "Iced mint tea",
    ingredients,
  });
  await author.create({ ...input, name: "Mint cooler", ingredients });
  const results = await recipesAs().getAll({
    query: "TEA",
    ingredientIds: recipe.ingredients.map((line) => line.ingredientId),
  });
  expect(results.map((result) => result.id)).toEqual([recipe.id]);
});

test("shares favorite counts but keeps the viewer's selection private", async () => {
  const { id, input } = await createTea();
  const reader = await prisma.user.create({ data: { name: "Lee" } });
  const viewer = recipesAs(reader.id);
  const favorite = { id, authorId: input.authorId };
  await viewer.favorite({ ...favorite, isFavorited: true });
  await expect(viewer.getDetails({ id })).resolves.toMatchObject({
    recipe: { favoriteCount: 1, isFavorited: true },
  });
  await expect(recipesAs().getDetails({ id })).resolves.toMatchObject({
    recipe: { favoriteCount: 1, isFavorited: false },
  });
  await viewer.favorite({ ...favorite, isFavorited: false });
  await expect(viewer.getDetails({ id })).resolves.toMatchObject({
    recipe: { favoriteCount: 0, isFavorited: false },
  });
});

test("keeps email-shaped names out of public recipe responses", async () => {
  const { id, input } = await createTea();
  await prisma.user.update({
    where: { id: input.authorId },
    data: { name: "name@example.test", username: "alias@example.test" },
  });
  expect((await recipesAs().getDetails({ id })).author).toMatchObject({
    name: null,
    username: null,
  });
});
