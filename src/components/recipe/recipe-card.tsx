import React from "react";

import Link from "next/link";
import { IoHeart } from "react-icons/io5";
import { Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/UI/card";
import type { RecipeSummary } from "~/models/recipe";

import { Badge } from "~/components/UI/badge";

export const RecipeCard = ({ recipe }: { recipe: RecipeSummary }) => {
  const totalTime = +(recipe.prepTime ?? 0) + +(recipe.cookTime ?? 0);
  return (
    <Link
      href={`/recipe/${recipe.id}`}
      aria-label={`Open recipe: ${recipe.name}`}
      className="group grid h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card variant="interactive">
        <div className="flex h-full flex-col justify-between">
          <div className="px-6 pb-3 pt-6">
            <CardHeader size="flush">
              <div className="mb-2 flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <CardTitle size="lg">
                    <span className="line-clamp-2 transition-colors group-hover:text-forked-primary">
                      {recipe.name}
                    </span>
                  </CardTitle>
                </div>
                <div className="ml-3 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <IoHeart className="h-4 w-4 fill-current text-forked-accent" />
                    <span className="text-sm font-medium text-foreground">
                      {recipe.favoriteCount}
                    </span>
                  </div>
                </div>
              </div>
              <p className="line-clamp-3 text-sm text-forked-secondary-foreground">
                {recipe.description}
              </p>
            </CardHeader>
          </div>
          <CardContent>
            {recipe.categories.length ? (
              <div className="mb-4 flex flex-wrap gap-2">
                {recipe.categories.map((category) => (
                  <Badge key={category.name} variant="subtle">
                    {category.name}
                  </Badge>
                ))}
              </div>
            ) : null}

            <div className="mb-4 flex items-center justify-between text-sm text-forked-secondary-foreground">
              <div className="flex items-center gap-4">
                {totalTime > 0 ? (
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{totalTime} min</span>
                  </div>
                ) : null}
                {recipe.servings ?? 0 > 0 ? (
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{recipe.servings}</span>
                  </div>
                ) : null}
              </div>
            </div>

            <span className="min-h-11 inline-flex items-center text-sm font-bold text-forked-primary underline-offset-4 transition-colors group-hover:underline">
              Open recipe
            </span>
          </CardContent>
        </div>
      </Card>
    </Link>
  );
};

export const Skeleton = () => {
  return (
    <div className="animate-pulse">
      <Card variant="surface">
        <div className="px-6 pb-3 pt-6">
          <CardHeader size="flush">
            <div className="mb-2 flex items-start justify-between">
              <div className="h-6 w-3/4 rounded bg-border"></div>
              <div className="h-6 w-16 rounded bg-border"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 w-full rounded bg-border"></div>
              <div className="h-4 w-2/3 rounded bg-border"></div>
            </div>
          </CardHeader>
        </div>
        <CardContent>
          <div className="mb-4 flex gap-2">
            <div className="h-5 w-16 rounded bg-border"></div>
            <div className="h-5 w-20 rounded bg-border"></div>
          </div>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex gap-4">
              <div className="h-4 w-16 rounded bg-border"></div>
              <div className="h-4 w-12 rounded bg-border"></div>
            </div>
            <div className="h-4 w-20 rounded bg-border"></div>
          </div>
          <div className="h-9 w-full rounded bg-border"></div>
        </CardContent>
      </Card>
    </div>
  );
};
