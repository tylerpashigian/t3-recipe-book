import React from "react";
import pluralize from "pluralize";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/UI/popover";
import { type Ingredient } from "~/models/ingredient";
import { type Recipe } from "~/models/recipe";
import { formatIngredientAmount } from "./utils/ingredient-display";
import { toFirstLetterUppercase } from "~/utils/string";

const ingredientStopWords = new Set([
  "a",
  "an",
  "and",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

type IngredientMatchEntry = {
  id: string;
  name: string;
  sectionName: string;
  quantity: number | null;
  unit: string | null;
  notes: string | null;
  normalizedName: string;
};

type IngredientLookup = {
  exact: Map<string, IngredientMatchEntry[]>;
  inflected: Map<string, IngredientMatchEntry[]>;
};

// Singularize each word so phrases such as "cherry tomatoes" also match.
const singularizePhrase = (phrase: string) =>
  phrase
    .split(" ")
    .map((token) => pluralize.singular(token))
    .join(" ");

const findIngredientMatches = (lookup: IngredientLookup, text: string) =>
  lookup.exact.get(text) ?? lookup.inflected.get(singularizePhrase(text));

type InstructionTokenMatch = {
  text: string;
  start: number;
  end: number;
  token: string;
  separatorAfter: string;
};

const normalizeForMatch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase();

const tokenizeIngredientName = (value: string) =>
  (value.match(/[\p{L}\p{N}']+/gu) ?? [])
    .map((token) => normalizeForMatch(token))
    .filter(
      (token) => token && token.length >= 2 && !ingredientStopWords.has(token),
    );

const isPhraseSeparator = (separator: string) =>
  separator.length > 0 && /^[ \t]+$/.test(separator);

type Props = {
  ingredients: Ingredient[];
  ingredientSections: Recipe["ingredientSections"];
  scalingOption: number;
};

export const useInstructions = ({
  ingredients,
  ingredientSections,
  scalingOption,
}: Props) => {
  const { ingredientPhraseLookup, ingredientTokenLookup, maxPhraseTokens } =
    React.useMemo(() => {
      const phraseLookup: IngredientLookup = {
        exact: new Map(),
        inflected: new Map(),
      };
      const tokenLookup: IngredientLookup = {
        exact: new Map(),
        inflected: new Map(),
      };
      let maxTokens = 1;
      const sectionNames = new Map(
        ingredientSections.map(({ id, name }) => [id, name]),
      );

      const addLookupEntry = (
        map: Map<string, IngredientMatchEntry[]>,
        key: string,
        entry: IngredientMatchEntry,
      ) => {
        const existing = map.get(key);
        if (existing) {
          if (!existing.some((item) => item.id === entry.id)) {
            existing.push(entry);
          }
        } else {
          map.set(key, [entry]);
        }
      };

      const addIngredientEntry = (
        lookup: IngredientLookup,
        key: string,
        entry: IngredientMatchEntry,
      ) => {
        addLookupEntry(lookup.exact, key, entry);
        addLookupEntry(lookup.inflected, singularizePhrase(key), entry);
      };

      ingredients.forEach((ingredient) => {
        const name = ingredient.name.trim();
        if (!name) {
          return;
        }

        const tokens = tokenizeIngredientName(name);
        if (!tokens.length) {
          return;
        }

        const ingredientEntry = {
          id: ingredient.id,
          name,
          sectionName: sectionNames.get(ingredient.sectionId)?.trim() ?? "",
          quantity: ingredient.quantity ?? null,
          unit: ingredient.unit ?? null,
          notes: ingredient.notes?.trim() ? ingredient.notes.trim() : null,
          normalizedName: tokens.join(" "),
        };

        maxTokens = Math.max(maxTokens, tokens.length);

        // Adding all individual tokens to allow for partial matches in instructions, ex. "olive oil" would match both "olive" and "oil"
        tokens.forEach((token) =>
          addIngredientEntry(tokenLookup, token, ingredientEntry),
        );

        // Matches all consecutive token combinations to allow for multi-word ingredient matching in instructions
        // Ex. "extra virgin olive oil" would match "olive oil" in instructions, but "oil" alone would still match as well
        for (let start = 0; start < tokens.length; start += 1) {
          for (let end = start + 2; end <= tokens.length; end += 1) {
            addIngredientEntry(
              phraseLookup,
              tokens.slice(start, end).join(" "),
              ingredientEntry,
            );
          }
        }
      });

      return {
        ingredientPhraseLookup: phraseLookup,
        ingredientTokenLookup: tokenLookup,
        maxPhraseTokens: maxTokens,
      };
    }, [ingredients, ingredientSections]);

  const renderInstructionContent = React.useCallback(
    (content: string) => {
      if (
        !ingredientPhraseLookup.exact.size &&
        !ingredientTokenLookup.exact.size
      ) {
        return content;
      }

      const parts: React.ReactNode[] = [];
      const wordRegex = /[\p{L}\p{N}']+/gu;
      const rawMatches = Array.from(content.matchAll(wordRegex));
      const matches: InstructionTokenMatch[] = rawMatches.map(
        (match, index) => {
          const start = match.index ?? 0;
          const end = start + match[0].length;
          const nextStart = rawMatches[index + 1]?.index;

          return {
            text: match[0],
            start,
            end,
            token: normalizeForMatch(match[0]),
            separatorAfter:
              nextStart === undefined ? "" : content.slice(end, nextStart),
          };
        },
      );

      if (!matches.length) {
        return content;
      }

      let lastIndex = 0;
      let index = 0;

      while (index < matches.length) {
        const current = matches[index];
        const startIndex = current?.start ?? 0;

        if (startIndex > lastIndex) {
          parts.push(content.slice(lastIndex, startIndex));
        }

        let matchedIngredients: IngredientMatchEntry[] | undefined;
        let matchedLength = 0;

        const maxLength = Math.min(maxPhraseTokens, matches.length - index);

        for (let length = maxLength; length >= 2; length -= 1) {
          const separatorsAreValid = matches
            .slice(index, index + length - 1)
            .every((match) => isPhraseSeparator(match.separatorAfter));

          if (!separatorsAreValid) {
            continue;
          }

          const phrase = matches
            .slice(index, index + length)
            .map((match) => match.token)
            .join(" ");
          const phraseMatch = findIngredientMatches(
            ingredientPhraseLookup,
            phrase,
          );
          if (phraseMatch) {
            const explicitMatches = phraseMatch.filter(
              (ingredient) =>
                ingredient.normalizedName === phrase ||
                singularizePhrase(ingredient.normalizedName) ===
                  singularizePhrase(phrase),
            );
            matchedIngredients = explicitMatches.length
              ? explicitMatches
              : phraseMatch;
            matchedLength = length;
            break;
          }
        }

        if (!matchedIngredients && current) {
          const tokenMatch = findIngredientMatches(
            ingredientTokenLookup,
            current.token,
          );
          if (!tokenMatch) {
            parts.push(current.text);
            lastIndex = current.end;
            index += 1;
            continue;
          }
          matchedIngredients = tokenMatch;
          matchedLength = 1;
        }

        const endIndex = matches[index + matchedLength - 1]?.end;
        const matchedText = content.slice(startIndex, endIndex);
        const showSections = (matchedIngredients?.length ?? 0) > 1;

        parts.push(
          <Popover key={`${startIndex}-${matchedText}`}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex whitespace-nowrap rounded bg-forked-secondary-foreground/20 px-1 py-0.5 text-left leading-none"
              >
                {matchedText}
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              className="max-w-64 w-auto break-words p-3 text-sm leading-relaxed"
            >
              <ul className="space-y-3">
                {matchedIngredients?.map((ingredient) => {
                  const quantity = formatIngredientAmount(
                    ingredient,
                    scalingOption,
                  );
                  return (
                    <li key={ingredient.id} className="space-y-0.5">
                      {showSections ? (
                        <p className="text-xs font-semibold text-muted-foreground">
                          {ingredient.sectionName || "Ingredients"}
                        </p>
                      ) : null}
                      <p>
                        <span className="font-medium text-foreground">
                          {toFirstLetterUppercase(ingredient.name)}
                        </span>
                        {quantity ? (
                          <span className="font-normal"> · {quantity}</span>
                        ) : null}
                      </p>
                      {!quantity ? (
                        <p className="text-xs text-muted-foreground">
                          Quantity not specified
                        </p>
                      ) : null}
                      {ingredient.notes ? (
                        <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                          {ingredient.notes}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>,
        );

        lastIndex = endIndex ?? startIndex + matchedText.length;
        index += matchedLength;
      }

      if (lastIndex < content.length) {
        parts.push(content.slice(lastIndex));
      }

      return parts;
    },
    [
      ingredientPhraseLookup,
      ingredientTokenLookup,
      maxPhraseTokens,
      scalingOption,
    ],
  );

  return { renderInstructionContent };
};
