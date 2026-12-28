"use client";

import React, { useState } from "react";
import { PROTECTED_ROUTES } from "~/utils/protected-routes";
import Head from "next/head";

import { Search, X } from "lucide-react";

import { useRecipes } from "~/hooks/data/recipes";
import { useRecipe } from "~/hooks/data/recipe";
import WithNavBar from "~/components/navigation/with-navbar";
import { Input } from "@forked/ui/input";
import { Combobox, type OptionType } from "@forked/ui/combobox";
import { categoryToOption } from "~/models/mappings/recipe";
import RecipeTable from "~/components/recipe/recipe-table";
import { Button } from "@forked/ui/button";
import { ButtonLink } from "~/components/button-link";

const Recipes = () => {
  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<OptionType[]>(
    [],
  );
  const normalizedQuery = query.trim();

  const { isLoading: isRecipeLoading, categories } = useRecipe();
  const { recipes, isLoading: isRecipesLoading } = useRecipes({
    query: normalizedQuery,
    categories: selectedCategories.map((category) => category.value),
  });

  const isLoading = isRecipeLoading || isRecipesLoading;
  const hasActiveFilters =
    normalizedQuery.length > 0 || selectedCategories.length > 0;
  const clearFilters = () => {
    setQuery("");
    setSelectedCategories([]);
  };
  const resultLabel = isLoading
    ? "Updating recipes"
    : `${recipes.length} ${recipes.length === 1 ? "recipe" : "recipes"}`;

  return (
    <>
      <Head>
        <title>Recipes</title>
        <meta name="Search all recipes" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <WithNavBar classes="bg-forked-neutral">
        <main className="flex w-full flex-col">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-12">
            <div className="mb-8 flex flex-col gap-5 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h1 className="text-headline text-foreground">All recipes</h1>
                <p className="mt-3 max-w-xl text-base leading-relaxed text-forked-secondary-foreground sm:text-lg">
                  A calm, ad-free collection of recipes worth returning to.
                </p>
              </div>
              <div className="shrink-0">
                <ButtonLink
                  size="lg"
                  fullWidth
                  href={PROTECTED_ROUTES.createRecipe}
                >
                  Add a recipe
                </ButtonLink>
              </div>
            </div>

            <div className="mb-6 rounded-lg border border-border bg-forked-background p-3 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative w-full flex-1">
                  <Input
                    placeholder="Search recipes"
                    leadingIcon={<Search />}
                    onChange={(query) => setQuery(query.target.value)}
                    value={query}
                  />
                </div>
                <div className="w-full sm:w-56">
                  <Combobox
                    options={[...(categories ?? []).map(categoryToOption)]}
                    selected={selectedCategories}
                    onChange={setSelectedCategories}
                    placeholder="Filter by category"
                  />
                </div>
              </div>
              <div className="min-h-7 flex items-center justify-between gap-3 pt-3 text-sm">
                <p className="text-forked-secondary-foreground">
                  {resultLabel}
                </p>
                {hasActiveFilters ? (
                  <Button
                    variant="accent"
                    size="compact"
                    onClick={clearFilters}
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </div>

            <RecipeTable
              isLoading={isLoading}
              recipes={recipes}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={clearFilters}
            />
          </div>
        </main>
      </WithNavBar>
    </>
  );
};

export default Recipes;
