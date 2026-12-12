import { randomUUID } from "node:crypto";
import { type Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { type RecipeSchemaRequestType } from "~/server/api/models/recipe";

function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function resolveRecipeIngredients(
  tx: Prisma.TransactionClient,
  ingredients: RecipeSchemaRequestType["ingredients"],
) {
  const selectedIds = [
    ...new Set(
      ingredients.flatMap(({ ingredientId }) =>
        ingredientId ? [ingredientId] : [],
      ),
    ),
  ];
  if (selectedIds.length) {
    const count = await tx.ingredient.count({
      where: { id: { in: selectedIds } },
    });
    if (count !== selectedIds.length) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "A selected ingredient is no longer in the catalog. Choose a match again.",
      });
    }
  }

  const namesToAdd = [
    ...new Set(
      ingredients.flatMap(({ newIngredientName }) =>
        newIngredientName ? [normalizeName(newIngredientName)] : [],
      ),
    ),
  ].sort();
  const idsByName = new Map<string, string>();
  if (namesToAdd.length) {
    const catalog = await tx.ingredient.findMany({
      select: { id: true, name: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    for (const entry of catalog) {
      const name = normalizeName(entry.name);
      if (!idsByName.has(name)) idsByName.set(name, entry.id);
    }

    for (const name of namesToAdd) {
      if (idsByName.has(name)) continue;
      // A single-model upsert on the unique name lets Postgres resolve concurrent inserts.
      const entry = await tx.ingredient.upsert({
        where: { name },
        create: { name },
        update: { name },
        select: { id: true },
      });
      idsByName.set(name, entry.id);
    }
  }

  return ingredients.map(
    ({ lineId, ingredientId, newIngredientName, ...line }) => {
      const id =
        ingredientId ?? idsByName.get(normalizeName(newIngredientName ?? ""));
      if (!id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Choose a match for every ingredient.",
        });
      }

      return { lineId, ...line, ingredientId: id };
    },
  );
}

export async function saveRecipeIngredients(
  tx: Prisma.TransactionClient,
  recipeId: string,
  input: Pick<RecipeSchemaRequestType, "ingredientSections" | "ingredients">,
) {
  const sections = new Map(
    input.ingredientSections.map((section, order) => [
      section.id,
      { ...section, order },
    ]),
  );
  if (
    sections.size !== input.ingredientSections.length ||
    input.ingredientSections.filter(({ name }) => !name).length > 1
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Keep one unnamed ingredient section and give each additional section a name.",
    });
  }

  const existingSections = new Map(
    (await tx.recipeIngredientSection.findMany({ where: { recipeId } })).map(
      (section) => [section.id, section],
    ),
  );
  const existingLineIds = new Set(
    (
      await tx.ingredientInRecipe.findMany({
        where: { recipeId },
        select: { id: true },
      })
    ).map(({ id }) => id),
  );

  const seenLineIds = new Set<string>();
  const ingredientGroups = new Map<string, Map<string, string>>();
  const sectionLineCounts = new Map<string, number>();
  const ingredients = await resolveRecipeIngredients(tx, input.ingredients);
  const lines = ingredients.map(({ lineId, sectionId, ...ingredient }) => {
    const section = sections.get(sectionId);
    if (!section) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Choose an ingredient section for every line.",
      });
    }
    if (lineId && (!existingLineIds.has(lineId) || seenLineIds.has(lineId))) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "An ingredient line is invalid or no longer on this recipe. Reload before editing.",
      });
    }
    if (lineId) seenLineIds.add(lineId);

    let groups = ingredientGroups.get(ingredient.ingredientId);
    if (!groups) {
      groups = new Map();
      ingredientGroups.set(ingredient.ingredientId, groups);
    }
    if (groups.has(sectionId)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "Use each ingredient once per section. Move or combine the repeated lines.",
      });
    }
    groups.set(sectionId, normalizeName(section.name));

    const order = sectionLineCounts.get(sectionId) ?? 0;
    sectionLineCounts.set(sectionId, order + 1);
    return { id: lineId, recipeId, sectionId, order, ...ingredient };
  });

  for (const groups of ingredientGroups.values()) {
    const names = new Set(groups.values());
    if (groups.size > 1 && (names.has("") || names.size !== groups.size)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "Give each section containing a repeated ingredient a different name.",
      });
    }
  }

  const sectionIds = new Map<string, string>();
  const newSections = [];
  for (const [key, { name, order }] of sections) {
    const existing = existingSections.get(key);
    const id = existing?.id ?? randomUUID();
    sectionIds.set(key, id);
    if (!existing) {
      newSections.push({ id, recipeId, name, order });
    } else if (existing.name !== name || existing.order !== order) {
      await tx.recipeIngredientSection.update({
        where: { id },
        data: { name, order },
      });
    }
  }
  if (newSections.length) {
    await tx.recipeIngredientSection.createMany({ data: newSections });
  }

  // Replace the recipe's line set atomically while retaining submitted row IDs.
  // This permits two lines of the same ingredient to swap sections in one edit.
  if (existingLineIds.size) {
    await tx.ingredientInRecipe.deleteMany({ where: { recipeId } });
  }
  if (lines.length) {
    await tx.ingredientInRecipe.createMany({
      data: lines.map(({ sectionId, ...line }) => ({
        ...line,
        sectionId: sectionIds.get(sectionId)!,
      })),
    });
  }
  const obsoleteIds = [...existingSections.keys()].filter(
    (id) => !sections.has(id),
  );
  if (obsoleteIds.length) {
    await tx.recipeIngredientSection.deleteMany({
      where: { recipeId, id: { in: obsoleteIds } },
    });
  }
}
