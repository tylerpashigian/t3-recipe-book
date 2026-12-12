import { load, type CheerioAPI } from "cheerio";
import { z } from "zod";

const recipeMetadata = z.object({
  "@type": z.union([z.string(), z.array(z.string())]),
  name: z.string().optional(),
  description: z.string().optional(),
  recipeIngredient: z.array(z.string()).optional(),
  recipeInstructions: z.unknown(),
  recipeCategory: z.unknown(),
  recipeYield: z.unknown(),
  prepTime: z.unknown(),
  cookTime: z.unknown(),
});

const metadataNode = z.object({ "@graph": z.array(z.unknown()).optional() });
const maxLines = 150;
const headingTags = ["h1", "h2", "h3", "h4", "h5", "h6"];
const headings = headingTags.join(",");
const ingredientsHeading = /^ingredients?\s*:?$/i;
const ignoredContent = "nav, footer, [hidden], #comments, .comments-area";

type IngredientLine = { text: string; section: string | null };

function findRecipe(
  nodes: unknown[],
): z.infer<typeof recipeMetadata> | undefined {
  for (const node of nodes.flat()) {
    const recipe = recipeMetadata.safeParse(node);
    if (
      recipe.success &&
      [recipe.data["@type"]].flat().some((type) => /(?:^|\/)Recipe$/.test(type))
    )
      return recipe.data;
    const graph = metadataNode.safeParse(node);
    if (graph.success && graph.data["@graph"]) {
      const nested = findRecipe(graph.data["@graph"]);
      if (nested) return nested;
    }
  }
}

function plainText(text: string) {
  return load(text, {}, false).text().trim();
}

function ingredientLineKey(text: string) {
  return text
    .replace(/(?<=\d)(?=[¼-¾⅐-⅞])/g, " ")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/⁄/g, "/")
    .replace(/[–—−]/g, "-")
    .replace(/^[\s▢☐□]+/, "")
    .replace(
      /(?<=\d)\s*([(),])\s*(?=\d)|[(),]/g,
      (_, numericPunctuation: string | undefined) => numericPunctuation ?? "",
    )
    .replace(/\s+/g, " ")
    .replace(/(?<!\d) | (?!\d)/g, "");
}

function groupedIngredientLists($: CheerioAPI) {
  return $(".ingredients-list > .ingredient-section")
    .toArray()
    .flatMap((element) => {
      const group = $(element);
      // The label above the list can end in a footnote marker.
      const section =
        group
          .children("p")
          .first()
          .text()
          .replace(/\*+\s*$/, "")
          .trim() || null;
      return group
        .children("ul, ol")
        .children("li")
        .toArray()
        .map((line) => ({ text: $(line).text().trim(), section }));
    });
}

function splitIngredientList($: CheerioAPI) {
  return $('[data-testid="IngredientList"] [class*="Description-"]')
    .toArray()
    .map((element) => {
      const description = $(element);
      const amount = description.prev('[class*="Amount-"]').text().trim();
      const section =
        description.prevAll("h3, h4").first().text().trim() || null;
      return {
        text: [amount, description.text().trim()].filter(Boolean).join(" "),
        section,
      };
    });
}

function structuredIngredientLists($: CheerioAPI) {
  return $(".mm-recipes-structured-ingredients")
    .toArray()
    .map((block) =>
      $(block)
        .children("ul.mm-recipes-structured-ingredients__list")
        .toArray()
        .flatMap((element) => {
          const list = $(element);
          const section =
            list
              .prev("p.mm-recipes-structured-ingredients__list-heading")
              .text()
              .trim() || null;
          return list
            .children("li")
            .toArray()
            .map((line) => ({ text: $(line).text().trim(), section }));
        }),
    );
}

function checkboxIngredientLists($: CheerioAPI) {
  return $(".o-Ingredients .o-Ingredients__m-Body")
    .toArray()
    .map((body) =>
      $(body)
        .children(
          ".o-Ingredients__a-Ingredient:not(.o-Ingredients__a-Ingredient--SelectAll)",
        )
        .toArray()
        .map((element) => {
          const line = $(element);
          const section =
            line
              .prevAll(".o-Ingredients__a-SubHeadline")
              .first()
              .text()
              .trim() || null;
          return { text: line.text().trim(), section };
        }),
    );
}

function visibleIngredientLists($: CheerioAPI) {
  return $(headings)
    .filter(
      (_, element) =>
        ingredientsHeading.test($(element).text().trim()) &&
        !$(element).closest(ignoredContent).length,
    )
    .toArray()
    .map((heading) => {
      const headingNode = $(heading);
      const level = headingTags.findIndex((tag) => headingNode.is(tag)) + 1;
      const sectionBoundary = headingTags.slice(0, level).join(",");
      const blocks = headingNode.nextUntil(
        `${sectionBoundary}, :has(${sectionBoundary})`,
      );
      return blocks
        .filter("ul, ol")
        .add(blocks.find("ul, ol"))
        .filter((_, element) => !$(element).closest(ignoredContent).length)
        .toArray()
        .flatMap((element) => {
          const list = $(element);
          const label = list.prev();
          const name = label.text().trim();
          const isLabel =
            label.is(headings) ||
            (label.is("p") &&
              label.children("strong:only-child").text().trim() === name);
          const section =
            isLabel &&
            !ingredientsHeading.test(name) &&
            !label.closest(ignoredContent).length
              ? name || null
              : null;
          return list
            .children("li")
            .filter(
              (_, line) =>
                !$(line).find("li").length &&
                !$(line).closest(ignoredContent).length,
            )
            .toArray()
            .map((line) => ({ text: $(line).text().trim(), section }));
        });
    });
}

function matchIngredientSections(
  metadataKeys: string[],
  lists: IngredientLine[][],
) {
  const keyedLists = lists.map((lines) =>
    lines.map(({ text, section }) => ({
      key: ingredientLineKey(text),
      section,
    })),
  );
  const exact = keyedLists.filter(
    (lines) =>
      lines.length === metadataKeys.length &&
      lines.every(({ key }, index) => key === metadataKeys[index]),
  );
  if (exact.length) {
    return metadataKeys.map((_, index) => {
      const section = exact[0]?.[index]?.section ?? null;
      return exact.every((lines) => lines[index]?.section === section)
        ? section
        : null;
    });
  }

  // A repeated line can only be placed safely when the whole list matches in order.
  const counts = new Map<string, number>();
  for (const key of metadataKeys) counts.set(key, (counts.get(key) ?? 0) + 1);
  const sectionsByKey = new Map<string, string | null>();
  for (const { key, section } of keyedLists.flat()) {
    const previous = sectionsByKey.get(key);
    sectionsByKey.set(
      key,
      previous === undefined || previous === section ? section : null,
    );
  }
  return metadataKeys.map((key) =>
    counts.get(key) === 1 ? sectionsByKey.get(key) ?? null : null,
  );
}

const instructionNode = z.object({
  name: z.string().optional(),
  text: z.string().optional(),
  itemListElement: z.unknown(),
});

function instructionText(input: unknown): { name: string; text: string }[] {
  if (typeof input === "string") return [{ name: "", text: plainText(input) }];
  if (Array.isArray(input)) return input.flatMap(instructionText);
  const parsed = instructionNode.safeParse(input);
  if (!parsed.success) return [];
  const { name, text, itemListElement } = parsed.data;
  if (itemListElement)
    return instructionText(itemListElement).map((step) => ({
      ...step,
      name: name ?? step.name,
    }));
  const content = text?.trim() ? text : name;
  return content ? [{ name: "", text: plainText(content) }] : [];
}

export function extractRecipeSource(html: string) {
  const $ = load(html);
  const recipe = findRecipe(
    $('script[type="application/ld+json"]')
      .toArray()
      .flatMap((script) => {
        try {
          const data: unknown = JSON.parse($(script).text());
          return [data];
        } catch {
          return [];
        }
      }),
  );

  const card = $(".wprm-recipe-container").first();
  const wprmIngredients = card
    .find(".wprm-recipe-ingredient-group")
    .toArray()
    .flatMap((group) => {
      const section =
        $(group).find(".wprm-recipe-group-name").first().text().trim() || null;
      return $(group)
        .find(".wprm-recipe-ingredient")
        .toArray()
        .map((line) => ({
          text: $(line).text().trim(),
          section,
        }));
    });
  const metadataIngredients =
    recipe?.recipeIngredient?.map(plainText).filter(Boolean) ?? [];
  const cardLists = [
    wprmIngredients,
    groupedIngredientLists($),
    splitIngredientList($),
    ...structuredIngredientLists($),
    ...checkboxIngredientLists($),
  ].filter((lines) => lines.length);
  const ingredientTexts = metadataIngredients.length
    ? metadataIngredients
    : (cardLists[0] ?? []).map(({ text }) => text).filter(Boolean);
  if (
    ingredientTexts.length > maxLines ||
    ingredientTexts.some((text) => text.length > 2000)
  ) {
    throw new Error(
      "The recipe has too many or unusually long ingredient lines.",
    );
  }

  const metadataKeys = metadataIngredients.map(ingredientLineKey);
  const matchingCardLists = cardLists.filter(
    (lines) =>
      lines.length === metadataKeys.length &&
      lines.every(
        ({ text }, index) => ingredientLineKey(text) === metadataKeys[index],
      ),
  );
  const sections = metadataKeys.length
    ? matchIngredientSections(
        metadataKeys,
        matchingCardLists.length
          ? matchingCardLists
          : [...cardLists, ...visibleIngredientLists($)],
      )
    : [];
  const sourceIngredients = metadataIngredients.length
    ? metadataIngredients.map((text, index) => ({
        text,
        section: sections[index] ?? null,
      }))
    : (cardLists[0] ?? []).filter(({ text }) => Boolean(text));

  const instructions = instructionText(recipe?.recipeInstructions);
  let pageLines: { sourceIndex: number; text: string }[] = [];
  if (
    !sourceIngredients.length ||
    !instructions.length ||
    !recipe?.name ||
    !recipe.description
  ) {
    $(
      "script, style, noscript, template, nav, footer, aside, [hidden], #comments, .comments-area",
    ).remove();
    const article = $("article, main").first();
    const body = card.length ? card : article.length ? article : $("body");
    body.find("br").replaceWith("\n");
    body.find("h1,h2,h3,h4,p,li,div").each((_, block) => {
      $(block).prepend("\n").append("\n");
    });
    pageLines = body
      .text()
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n")
      .slice(0, 35000)
      .split("\n")
      .map((text, sourceIndex) => ({ sourceIndex, text }));
  }

  return {
    name: recipe?.name ? plainText(recipe.name) : null,
    description: recipe?.description ? plainText(recipe.description) : null,
    ingredients: sourceIngredients.map((line, sourceIndex) => ({
      ...line,
      sourceIndex,
    })),
    instructions,
    category: recipe?.recipeCategory,
    yield: recipe?.recipeYield,
    prepTime: recipe?.prepTime,
    cookTime: recipe?.cookTime,
    pageLines,
  };
}
