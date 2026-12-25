import { getDisplayName } from "~/utils/display-name";
import React from "react";

import { Metadata } from "next";
import toast from "react-hot-toast";
import { FaUser } from "react-icons/fa6";

import { api } from "~/trpc/server";
import WithNavBar from "~/components/navigation/with-navbar";
import RecipeTable from "~/components/recipe/recipe-table";
import { Card, CardContent } from "@forked/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@forked/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@forked/ui/tabs";

type Props = {
  params: Promise<{ id: string }>;
  // searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export const metadata: Metadata = {
  title: "Profile",
  description: "User Profile",
};

const Profile = async ({ params }: Props) => {
  // TODO: find a way to reuse this with client components
  const { id } = await params;
  const { user, recipes, favorites } = await api.user.getUser({ id: id });

  if (!user) {
    toast.error("User not found");
  }

  const displayName = getDisplayName(user);

  return (
    <WithNavBar classes="bg-forked-neutral">
      <main className="mx-auto max-w-6xl p-4 py-6 md:px-6 md:py-8">
        <div className="mb-8">
          <Card variant="surface">
            <CardContent size="lg">
              <div className="flex flex-col items-start gap-6 md:flex-row md:items-center">
                <Avatar size="lg" variant="framed">
                  <AvatarImage alt="User Avatar" src={user?.image ?? ""} />
                  <AvatarFallback>
                    <FaUser />
                  </AvatarFallback>
                </Avatar>

                <div className="w-full flex-1 md:w-auto">
                  <div className="mb-4 flex w-full flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      {displayName ? (
                        <h1 className="mb-1 text-3xl font-bold text-foreground">
                          {displayName}
                        </h1>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-foreground">
                        {recipes.length}
                      </div>
                      <div className="text-sm text-forked-secondary-foreground">
                        Recipes
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-foreground">
                        {favorites.length}
                      </div>
                      <div className="text-sm text-forked-secondary-foreground">
                        Favorites
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="flex w-full flex-col items-center rounded-b-xl dark:bg-gray-900">
          <Tabs defaultValue="recipes">
            <div className="flex flex-col items-center">
              <div className="mb-4">
                <TabsList>
                  <TabsTrigger value="recipes">
                    Recipes
                    <span className="ml-2 text-gray-500 dark:text-gray-400">
                      {recipes.length}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="favorites">
                    Favorites
                    <span className="ml-2 text-gray-500 dark:text-gray-400">
                      {favorites.length}
                    </span>
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="recipes">
                <RecipeTable
                  isLoading={false}
                  recipes={recipes.map((recipe) => ({
                    id: recipe.id,
                    name: recipe.name,
                    description: recipe.description,
                    categories: recipe.categories,
                    favoriteCount: recipe._count.favorites,
                    servings: recipe.servings,
                    prepTime: recipe.prepTime,
                    cookTime: recipe.cookTime,
                  }))}
                />
              </TabsContent>
              <TabsContent value="favorites">
                <RecipeTable
                  isLoading={false}
                  recipes={favorites.map((recipe) => ({
                    id: recipe.id,
                    name: recipe.name,
                    description: recipe.description,
                    categories: recipe.categories,
                    favoriteCount: recipe._count.favorites,
                    servings: recipe.servings,
                    prepTime: recipe.prepTime,
                    cookTime: recipe.cookTime,
                  }))}
                />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </WithNavBar>
  );
};

export default Profile;
