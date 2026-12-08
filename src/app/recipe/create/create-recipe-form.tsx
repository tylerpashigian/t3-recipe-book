"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import toast from "react-hot-toast";

import { useRecipe } from "~/hooks/data/recipe";
import RecipeForm from "~/components/recipe/recipe-form";
import WithNavBar from "~/components/navigation/with-navbar";
import { type RecipeFormModel } from "~/models/recipe";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/UI/alert-dialog";
import { Button } from "~/components/UI/button";
import { Input } from "~/components/UI/input";
import { api } from "~/trpc/react";

const resetDateFormat = new Intl.DateTimeFormat(undefined, {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export default function CreateRecipeForm({ userId }: { userId: string }) {
  const router = useRouter();
  const { create, isLoading, isCreated, categories, allIngredients } =
    useRecipe();
  const [importUrl, setImportUrl] = useState("");
  const [isImportConfirmationOpen, setIsImportConfirmationOpen] =
    useState(false);
  const { data: usage, refetch: refreshUsage } =
    api.recipes.getImportUsage.useQuery();
  const importer = api.recipes.importFromUrl.useMutation({
    onSuccess: () => {
      void refreshUsage();
    },
  });
  const preview = importer.data;
  const recipeUrl = importUrl.trim();
  const isFormBusy = isLoading || importer.isPending || isCreated;
  const canImport = Boolean(recipeUrl) && !isFormBusy;

  const createHandler = async (recipeToCreate: RecipeFormModel) => {
    if (!recipeToCreate.name || !userId || isFormBusy) return;

    try {
      const { recipe } = await toast.promise(
        create(recipeToCreate, userId, { importReceiptId: preview?.receiptId }),
        {
          error: (error: unknown) =>
            error instanceof Error ? error.message : "Failed to create recipe.",
          loading: "Creating recipe",
          success: "Recipe created",
        },
      );
      router.push(`/recipe/${recipe.id}`);
    } finally {
      if (preview) void refreshUsage();
    }
  };

  const renderImportPanel = (isDirty: boolean) => (
    <div className="mb-7 space-y-2 rounded-lg border border-border bg-forked-background p-4">
      {preview ? (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            if (isDirty) setIsImportConfirmationOpen(true);
            else importer.reset();
          }}
          disabled={isFormBusy}
        >
          Discard preview
        </Button>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!canImport) return;
            if (isDirty) {
              setIsImportConfirmationOpen(true);
              return;
            }
            importer.mutate({ url: recipeUrl });
          }}
        >
          <label className="block font-semibold" htmlFor="recipe-import-url">
            Paste a recipe URL
          </label>
          <p className="text-sm text-muted-foreground">
            Import a recipe from a website to fill in the form below.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="recipe-import-url"
              type="url"
              maxLength={2048}
              placeholder="https://example.com/recipe"
              value={importUrl}
              onChange={(event) => {
                setImportUrl(event.target.value);
                if (importer.error) importer.reset();
              }}
              disabled={importer.isPending}
              aria-describedby={
                importer.error ? "recipe-import-error" : undefined
              }
              aria-invalid={Boolean(importer.error)}
            />
            <Button type="submit" disabled={!canImport}>
              {importer.isPending ? "Preparing draft…" : "Import recipe"}
            </Button>
          </div>
          {importer.error ? (
            <p
              id="recipe-import-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {importer.error.message}
            </p>
          ) : null}
          {importer.isPending ? (
            <span role="status" className="sr-only">
              Preparing recipe draft
            </span>
          ) : null}
        </form>
      )}
      {usage ? (
        <p className="text-sm text-muted-foreground" role="status">
          {usage.remaining} of {usage.limit} imported saves remaining. Resets{" "}
          <time dateTime={usage.resetsAt.toISOString()}>
            {resetDateFormat.format(usage.resetsAt)}
          </time>
          .{usage.remaining === 0 ? " You can still preview recipes." : ""}
        </p>
      ) : null}
    </div>
  );

  return (
    <WithNavBar classes="bg-forked-neutral">
      <main className="mx-auto flex w-full max-w-6xl flex-col px-4 py-8 sm:px-6 md:py-12">
        <RecipeForm
          key={preview?.receiptId ?? "manual"}
          draft={preview?.draft}
          allIngredients={allIngredients}
          categories={categories}
          onSubmit={createHandler}
          isLoading={isFormBusy}
          isOpeningRecipe={isCreated}
          renderBeforeForm={renderImportPanel}
        />
        <AlertDialog
          open={isImportConfirmationOpen}
          onOpenChange={setIsImportConfirmationOpen}
        >
          <AlertDialogContent className="max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl motion-reduce:animate-none sm:max-w-md sm:rounded-xl">
            <AlertDialogHeader className="text-left">
              <AlertDialogTitle>
                {preview ? "Discard your preview?" : "Replace your draft?"}
              </AlertDialogTitle>
              <AlertDialogDescription className="leading-relaxed">
                {preview
                  ? "You’ll lose the imported recipe and any changes you’ve made to it."
                  : "Your unsaved recipe edits will be replaced when the import preview is ready."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2 sm:space-x-0">
              <AlertDialogCancel className="mt-0">
                Keep editing
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={preview ? isFormBusy : !canImport}
                onClick={() => {
                  if (preview) importer.reset();
                  else importer.mutate({ url: recipeUrl });
                }}
              >
                {preview ? "Discard preview" : "Replace and import"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </WithNavBar>
  );
}
