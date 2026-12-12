import React, { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import { Calculator, Clock, Users } from "lucide-react";

import LikeButton from "~/components/UI/like-button";
import Separator from "~/components/UI/separator";
import { Button } from "~/components/UI/button";
import { Badge } from "~/components/UI/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/UI/card";
import { formatIngredientAmount } from "~/components/recipe/utils/ingredient-display";
import { type Recipe, type Author } from "~/models/recipe";
import { formatFraction } from "~/utils/conversions";
import { toFirstLetterUppercase } from "~/utils/string";
import { useInstructions } from "./use-instructions";

export enum DetailsPageType {
  Details,
  Edit,
}

type Props = {
  isViewerStateReady?: boolean;
  recipe: Recipe;
  author?: Author;
  pageTypeHandler: () => void;
  onDelete: () => Promise<void>;
  onFavorite: (favorited: boolean) => Promise<void>;
};

const RecipeDetails = ({
  isViewerStateReady = true,
  recipe,
  author,
  pageTypeHandler,
  onDelete,
  onFavorite,
}: Props) => {
  const { data: session } = useSession();
  const viewerId = session?.user.id;
  const displayName = author?.name ?? author?.username;

  const hasMetadata = recipe.prepTime ?? recipe.cookTime ?? recipe.servings;

  const hasNutritionInfo =
    recipe.calories ?? recipe.protein ?? recipe.carbs ?? recipe.fat;

  const scalingOptions = [0.5, 1, 2];

  const [selectedScalingOption, setSelectedScalingOption] = useState(1);

  const { renderInstructionContent } = useInstructions({
    ingredients: recipe.ingredients,
    ingredientSections: recipe.ingredientSections,
    scalingOption: selectedScalingOption,
  });

  const ingredientSections = [...recipe.ingredientSections]
    .sort((a, b) => a.order - b.order)
    .map((section) => ({
      ...section,
      ingredients: recipe.ingredients.filter(
        ({ sectionId }) => sectionId === section.id,
      ),
    }))
    .filter(({ ingredients }) => ingredients.length > 0);

  const instructionSections = recipe.instructionSections
    .map((section) => ({
      ...section,
      steps: [...section.steps].sort((a, b) => a.order - b.order),
    }))
    .sort((a, b) => a.order - b.order);

  const instructionSectionsWithSteps = instructionSections.filter(
    (section) => section.steps.length > 0,
  );

  const showAsSingleSection =
    instructionSectionsWithSteps.length === 1 &&
    instructionSectionsWithSteps[0]?.name.trim() === "";

  return (
    <div className="mx-auto w-full space-y-8">
      <div className="flex w-full items-start justify-between">
        <div className="w-full space-y-4">
          <div className="flex w-full items-center gap-3">
            <div className="flex w-full justify-between">
              <div className="flex flex-col gap-4 md:flex-row">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">
                  {recipe.name}
                </h1>
                <div className="flex items-center gap-3">
                  {!!viewerId && author && isViewerStateReady && (
                    <LikeButton
                      isInitiallyLiked={recipe.isFavorited}
                      onClick={(favorited: boolean) =>
                        void onFavorite(favorited)
                      }
                    />
                  )}
                  <span>{recipe.favoriteCount} Favorites(s)</span>
                </div>
              </div>
              {!!viewerId && viewerId === author?.id ? (
                <div className="flex gap-2">
                  <Button onClick={pageTypeHandler}>Edit</Button>
                  <Button
                    variant={"destructive"}
                    onClick={() => void onDelete()}
                  >
                    Delete
                  </Button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {recipe.categories.map((category) => {
              return (
                <Badge key={category.id} variant="accent">
                  {category.name}
                </Badge>
              );
            })}
          </div>

          {hasMetadata ? (
            <div className="flex flex-wrap gap-4">
              {recipe.prepTime ? (
                <div className="flex items-center gap-2 text-forked-secondary-foreground">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    Prep: {recipe.prepTime} min
                  </span>
                </div>
              ) : null}
              {recipe.cookTime ? (
                <div className="flex items-center gap-2 text-forked-secondary-foreground">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    Cook: {recipe.cookTime} min
                  </span>
                </div>
              ) : null}
              {recipe.servings ? (
                <div className="flex items-center gap-2 text-forked-secondary-foreground">
                  <Users className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {recipe.servings * selectedScalingOption} servings
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}

          {hasNutritionInfo ? (
            <div className="grid grid-cols-2 gap-4 md:flex md:flex-wrap">
              {recipe.calories ? (
                <p className="text-sm font-medium text-forked-secondary-foreground">
                  Calories: {recipe.calories} (kcal)
                </p>
              ) : null}
              {recipe.protein ? (
                <p className="text-sm font-medium text-forked-secondary-foreground">
                  Protein: {recipe.protein} (g)
                </p>
              ) : null}
              {recipe.carbs ? (
                <p className="text-sm font-medium text-forked-secondary-foreground">
                  Carbs: {recipe.carbs} (g)
                </p>
              ) : null}
              {recipe.fat ? (
                <p className="text-sm font-medium text-forked-secondary-foreground">
                  Fat: {recipe.fat} (g)
                </p>
              ) : null}
            </div>
          ) : null}

          {recipe.description ? (
            <p className="max-w-3xl text-lg leading-relaxed text-forked-secondary-foreground">
              {recipe.description}
            </p>
          ) : null}
          {recipe.sourceUrl ? (
            <a
              href={recipe.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm underline"
            >
              Original recipe
            </a>
          ) : null}
        </div>
      </div>

      <Card className="border border-border bg-forked-background">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calculator />
            <CardTitle className="text-xl text-foreground">
              Recipe Scaling
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-forked-secondary-foreground">Scale:</span>
            {scalingOptions.map((option) => (
              <Button
                key={option}
                onClick={() => setSelectedScalingOption(option)}
                variant={
                  option === selectedScalingOption ? "default" : "outline"
                }
              >
                {formatFraction(option)}x
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="border border-border bg-forked-background">
            <CardHeader>
              <CardTitle className="text-xl text-foreground">
                Ingredients
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ingredientSections.length ? (
                <div className="space-y-5">
                  {ingredientSections.map((section) => (
                    <div key={section.id} className="space-y-2">
                      {section.name.trim() || ingredientSections.length > 1 ? (
                        <h3 className="text-sm font-semibold text-foreground">
                          {section.name.trim() || "Ingredients"}
                        </h3>
                      ) : null}
                      <ul className="list-inside list-disc space-y-3">
                        {section.ingredients.map((ingredient) => {
                          const quantityWithUnit = formatIngredientAmount(
                            ingredient,
                            selectedScalingOption,
                          );
                          return (
                            <li
                              key={ingredient.id}
                              className="break-words text-sm leading-relaxed text-forked-secondary-foreground"
                            >
                              {toFirstLetterUppercase(ingredient.name)}
                              {quantityWithUnit
                                ? ` (${quantityWithUnit})`
                                : null}
                              {ingredient.notes?.trim() ? (
                                <span className="block whitespace-pre-wrap text-xs text-muted-foreground">
                                  {ingredient.notes}
                                </span>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-forked-secondary-foreground">
                  No ingredients listed.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="border border-border bg-forked-background">
            <CardHeader>
              <CardTitle className="text-xl text-foreground">
                Instructions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {instructionSectionsWithSteps.length ? (
                showAsSingleSection ? (
                  <ol className="list-inside list-decimal space-y-6">
                    {instructionSectionsWithSteps[0]?.steps.map(
                      (instruction) => (
                        <li
                          key={instruction.id}
                          className="gap-4 text-sm leading-relaxed text-forked-secondary-foreground"
                        >
                          {renderInstructionContent(instruction.content)}
                        </li>
                      ),
                    )}
                  </ol>
                ) : (
                  <div className="space-y-6">
                    {instructionSectionsWithSteps.map((section) => (
                      <div key={section.id} className="space-y-3">
                        {section.name.trim() ? (
                          <h3 className="text-sm font-semibold text-foreground">
                            {section.name}
                          </h3>
                        ) : null}
                        <ol className="list-inside list-decimal space-y-4">
                          {section.steps.map((instruction) => (
                            <li
                              key={instruction.id}
                              className="gap-4 text-sm leading-relaxed text-forked-secondary-foreground"
                            >
                              {renderInstructionContent(instruction.content)}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <p className="text-sm text-forked-secondary-foreground">
                  No steps listed.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      {author && displayName && (
        <p>
          Author:
          <span>
            <Button className="px-2" variant={"link"} asChild>
              <Link href={`/user/${author.id}`}>{displayName}</Link>
            </Button>
          </span>
        </p>
      )}
    </div>
  );
};

export default RecipeDetails;
