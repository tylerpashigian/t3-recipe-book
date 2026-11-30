import { PrismaClient, type Prisma } from "@prisma/client";
import { requireLocalDatabase } from "./local-database.cjs";
import { hashPassword } from "../src/utils/conversions";

const categoryNames = [
  "American",
  "Asian",
  "Grilling",
  "Healthy",
  "Holiday",
  "Italian",
  "Mexican",
  "Seafood",
  "Side",
] as const;

const users = [
  {
    id: "seed-user-riley",
    name: "Riley Chen",
    username: "seed-riley",
    email: "riley@example.test",
    password: hashPassword("forked-local"),
  },
  {
    id: "seed-user-jamie",
    name: "Jamie Rivera",
    username: "seed-jamie",
    email: "jamie@example.test",
    password: hashPassword("forked-local"),
  },
] satisfies Prisma.UserCreateInput[];

type SeedIngredient = Pick<
  Prisma.IngredientInRecipeCreateManyInput,
  "quantity" | "unit" | "notes"
> & {
  name: string;
};

type SeedRecipe = {
  data: Prisma.RecipeCreateInput & { id: string };
  categories: (typeof categoryNames)[number][];
  sections: {
    name: string;
    ingredients: SeedIngredient[];
  }[];
};

// Adapted from the linked recipes in Forked's development collection.
const recipes = [
  {
    data: {
      id: "seed-recipe-fresh-tomato-pasta",
      name: "Fresh Tomato Pasta",
      description:
        "Rotini tossed with blistered cherry tomatoes, herbs, and pesto.",
      sourceUrl:
        "https://dev.forkedrecipes.io/recipe/clw3nuugk0000q18j35dwg52c",
      authorId: "seed-user-riley",
      instructionSections: {
        create: {
          order: 0,
          steps: {
            create: [
              {
                order: 0,
                content:
                  "Heat the olive oil over medium heat. Add the cherry tomatoes, garlic, thyme, oregano, red pepper flakes, salt and black pepper. Cook until the tomatoes begin to burst, about 4–5 minutes, then crush them with a fork.",
              },
              {
                order: 1,
                content:
                  "While the sauce cooks, prepare the rotini according to the package directions.",
              },
              {
                order: 2,
                content:
                  "Stir pesto into the sauce, then toss with the drained rotini and serve.",
              },
            ],
          },
        },
      },
    },
    categories: ["Italian"],
    sections: [
      {
        name: "",
        ingredients: [
          { name: "olive oil", quantity: 2, unit: "tbsp" },
          { name: "cherry tomatoes", quantity: 3, unit: "cups" },
          { name: "garlic", quantity: 4, unit: "cloves" },
          { name: "fresh thyme", quantity: 2, unit: "tbsp" },
          {
            name: "fresh oregano",
            quantity: 2,
            unit: "tbsp",
            notes: "Chopped",
          },
          { name: "red pepper flakes", quantity: 1, unit: "pinch" },
          { name: "salt", quantity: 1, unit: "pinch" },
          { name: "black pepper", quantity: 1, unit: "pinch" },
          { name: "rotini", quantity: 1, unit: "pound" },
          { name: "pesto", quantity: 0.25, unit: "cup" },
        ],
      },
    ],
  },
  {
    data: {
      id: "seed-recipe-carne-asada",
      name: "Carne Asada",
      description: "Spice-rubbed flank steak served with grilled corn salsa.",
      sourceUrl:
        "https://dev.forkedrecipes.io/recipe/clyvsaaun000075j816fh3mu2",
      authorId: "seed-user-jamie",
      servings: 4,
      prepTime: 30,
      cookTime: 30,
      instructionSections: {
        create: [
          {
            name: "Dry rub",
            order: 0,
            steps: {
              create: {
                order: 0,
                content:
                  "Mix the brown sugar, ancho chile powder, paprika, salt, black pepper, cayenne pepper, granulated garlic, mustard powder, coriander and cumin.",
              },
            },
          },
          {
            name: "Corn salsa",
            order: 1,
            steps: {
              create: {
                order: 0,
                content:
                  "Grill the corn over medium-high heat until lightly browned all over, about 8–10 minutes. Cool it, cut the kernels off the cobs, and toss with red onion, jalapeño, cherry tomatoes, cilantro and lime juice. Season with salt and black pepper.",
              },
            },
          },
          {
            name: "Steak",
            order: 2,
            steps: {
              create: [
                {
                  order: 0,
                  content:
                    "Coat the flank steak with the dry rub and drizzle with oil. Grill until browned and cooked to your desired doneness, moving it to a cooler spot if flare-ups occur.",
                },
                {
                  order: 1,
                  content:
                    "Rest the steak for 10 minutes. Return it to the grill briefly to crisp the outside, then slice against the grain and serve with the corn salsa.",
                },
              ],
            },
          },
        ],
      },
    },
    categories: ["Grilling", "Mexican"],
    sections: [
      {
        name: "Dry rub",
        ingredients: [
          { name: "brown sugar", quantity: 2, unit: "tbsp" },
          { name: "ancho chile powder", quantity: 1, unit: "tbsp" },
          { name: "paprika", quantity: 1, unit: "tbsp" },
          { name: "salt", quantity: 2, unit: "tsp" },
          { name: "black pepper", quantity: 2, unit: "tsp" },
          { name: "cayenne pepper", quantity: 1, unit: "tsp" },
          { name: "granulated garlic", quantity: 1, unit: "tsp" },
          { name: "English mustard powder", quantity: 1, unit: "tsp" },
          { name: "ground coriander", quantity: 0.5, unit: "tsp" },
          { name: "ground cumin", quantity: 0.5, unit: "tsp" },
        ],
      },
      {
        name: "Corn salsa",
        ingredients: [
          { name: "corn", quantity: 3, unit: "ears" },
          { name: "red onion", quantity: 0.25 },
          { name: "jalapeño pepper", quantity: 1 },
          { name: "cherry tomatoes", quantity: 1 },
          {
            name: "fresh cilantro",
            quantity: 1,
            unit: "cup",
            notes: "Chopped",
          },
          {
            name: "lime juice",
            quantity: 1 / 3,
            unit: "cup",
            notes: "Freshly squeezed",
          },
          { name: "salt", notes: "To taste" },
          { name: "black pepper", notes: "To taste" },
        ],
      },
      {
        name: "Steak",
        ingredients: [
          { name: "flank steak", quantity: 1.5, unit: "pounds" },
          { name: "neutral oil", quantity: 2, unit: "tbsp" },
        ],
      },
    ],
  },
  {
    data: {
      id: "seed-recipe-baked-sweet-potato-wedges",
      name: "Baked Sweet Potato Wedges",
      description:
        "Oven-baked wedges seasoned with thyme, garlic and red pepper flakes.",
      sourceUrl:
        "https://dev.forkedrecipes.io/recipe/clvux1662000010r499ors9w0",
      authorId: "seed-user-riley",
      servings: 3,
      prepTime: 10,
      cookTime: 35,
      instructionSections: {
        create: {
          order: 0,
          steps: {
            create: [
              {
                order: 0,
                content:
                  "Heat the oven to 450°F and line two baking sheets with parchment paper.",
              },
              {
                order: 1,
                content:
                  "Cut the sweet potatoes into wedges about half an inch thick at the widest end.",
              },
              {
                order: 2,
                content:
                  "Stir together avocado oil, thyme, sea salt, garlic powder, onion powder, black pepper and red pepper flakes. Toss with the wedges.",
              },
              {
                order: 3,
                content:
                  "Spread the wedges out on the prepared sheets. Bake for 20 minutes, flip, and bake another 15 minutes until crisp and golden.",
              },
            ],
          },
        },
      },
    },
    categories: ["Side"],
    sections: [
      {
        name: "",
        ingredients: [
          { name: "sweet potato", quantity: 3 },
          { name: "avocado oil", quantity: 1 / 3, unit: "cup" },
          { name: "fresh thyme", quantity: 1, unit: "tbsp" },
          { name: "sea salt", quantity: 1, unit: "tsp" },
          { name: "garlic powder", quantity: 0.5, unit: "tsp" },
          { name: "onion powder", quantity: 0.5, unit: "tsp" },
          { name: "black pepper", quantity: 0.25, unit: "tsp" },
          { name: "red pepper flakes", quantity: 0.25, unit: "tsp" },
        ],
      },
    ],
  },
] satisfies SeedRecipe[];

async function seed(prisma: Prisma.TransactionClient) {
  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: user,
      update: {},
    });
  }

  const categoryIds = new Map<string, string>();
  for (const name of categoryNames) {
    const id = `seed-category-${name.toLowerCase()}`;
    const existing = await prisma.recipeCategory.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      orderBy: { id: "asc" },
    });
    const category =
      existing ??
      (await prisma.recipeCategory.upsert({
        where: { id },
        create: { id, name },
        update: {},
      }));
    categoryIds.set(name, category.id);
  }

  const ingredientNames = new Set([
    "chicken breast",
    "chicken thighs",
    ...recipes.flatMap(({ sections }) =>
      sections.flatMap(({ ingredients }) =>
        ingredients.map(({ name }) => name.toLowerCase()),
      ),
    ),
  ]);
  const ingredientIds = new Map<string, string>();
  for (const name of ingredientNames) {
    const existing = await prisma.ingredient.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      orderBy: { id: "asc" },
    });
    const ingredient =
      existing ??
      (await prisma.ingredient.upsert({
        where: { name },
        create: { name },
        update: {},
      }));
    ingredientIds.set(name, ingredient.id);
  }

  for (const recipe of recipes) {
    if (await prisma.recipe.findUnique({ where: { id: recipe.data.id } }))
      continue;

    await prisma.recipe.create({
      data: {
        ...recipe.data,
        categories: {
          connect: recipe.categories.map((name) => ({
            id: seedId(categoryIds, name),
          })),
        },
      },
    });

    for (const [order, section] of recipe.sections.entries()) {
      const { id: sectionId } = await prisma.recipeIngredientSection.create({
        data: { recipeId: recipe.data.id, name: section.name, order },
      });
      await prisma.ingredientInRecipe.createMany({
        data: section.ingredients.map(({ name, ...ingredient }, order) => ({
          ...ingredient,
          ingredientId: seedId(ingredientIds, name.toLowerCase()),
          recipeId: recipe.data.id,
          sectionId,
          order,
        })),
      });
    }
  }
}

function seedId(ids: Map<string, string>, name: string) {
  const id = ids.get(name);
  if (!id) throw new Error(`Missing seed record for ${name}.`);
  return id;
}

async function main() {
  requireLocalDatabase(process.env.DATABASE_URL);

  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(seed);
    console.log("Local recipe seed is ready.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
