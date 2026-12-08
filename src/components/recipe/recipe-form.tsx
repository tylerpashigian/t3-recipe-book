"use client";

import { useId, useState, type ReactNode } from "react";

import { useForm } from "@tanstack/react-form";
import { IoClose } from "react-icons/io5";
import { Plus } from "lucide-react";

import { useViewportPosition } from "~/hooks/use-viewport-position";
import { Button } from "~/components/UI/button";
import { FieldSet } from "~/components/UI/field";
import { Input } from "~/components/UI/input";
import Separator from "~/components/UI/separator";
import { Combobox, type OptionType } from "~/components/UI/combobox";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/UI/card";
import { Textarea } from "../UI/textarea";
import { RecipeUrlSchema } from "~/server/api/models/recipe-url";
import { type IngredientSummary } from "~/models/ingredient";
import type {
  Recipe,
  Category,
  RecipeFormModel,
  InstructionSectionFormModel,
} from "~/models/recipe";
import {
  categoryToOption,
  convertRecipeToRecipeForm,
  optionToCategory,
} from "~/models/mappings/recipe";
import RecipeIngredientSections, {
  ingredientSectionIssues,
} from "./recipe-ingredient-sections";

type Props = {
  categories?: Category[];
  allIngredients?: IngredientSummary[];
  recipe?: Recipe;
  draft?: RecipeFormModel;
  isLoading?: boolean;
  isOpeningRecipe?: boolean;
  renderBeforeForm?: (isDirty: boolean) => ReactNode;
  onSubmit?: (recipe: RecipeFormModel) => Promise<void> | void;
  onCancel?: () => Promise<void> | void;
};

function recipeIssues(
  values: RecipeFormModel,
  catalogNames: ReadonlyMap<string, string>,
) {
  const issues = ingredientSectionIssues(values, catalogNames);
  if (!values.name.trim()) issues.push("Enter a recipe name.");
  if (
    values.sourceUrl?.trim() &&
    !RecipeUrlSchema.safeParse(values.sourceUrl).success
  ) {
    issues.push("Enter a valid recipe source URL.");
  }
  const unresolved = values.ingredients.filter(
    ({ ingredientId, newIngredientName }) =>
      !ingredientId && !newIngredientName?.trim(),
  ).length;
  if (unresolved)
    issues.push(
      `Choose a match for ${unresolved} ingredient${
        unresolved === 1 ? "" : "s"
      }.`,
    );
  if (
    values.ingredients.some(
      ({ unit, quantity }) =>
        (unit !== null && !unit.trim()) ||
        (quantity !== null && (!Number.isFinite(quantity) || quantity < 0)),
    )
  )
    issues.push("Check ingredient quantities and units.");
  if (
    [
      values.servings,
      values.prepTime,
      values.cookTime,
      values.calories,
      values.protein,
      values.carbs,
      values.fat,
    ].some((value) => value != null && (!Number.isInteger(value) || value < 0))
  ) {
    issues.push(
      "Use whole, nonnegative numbers for servings, timing and nutrition.",
    );
  }
  if (
    values.instructionSections.some(
      ({ steps }) =>
        !steps.length || steps.some(({ content }) => !content.trim()),
    )
  )
    issues.push("Add at least one non-empty step to each instruction section.");
  return issues;
}

const RecipeForm = ({
  recipe,
  draft,
  allIngredients = [],
  categories = [],
  isLoading = false,
  isOpeningRecipe = false,
  renderBeforeForm,
  onSubmit,
  onCancel,
}: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  // Account for the fixed navbar when the top save action scrolls behind it.
  const { ref: topSaveAction, isAbove: showSaveFooter } =
    useViewportPosition(80);
  const { ref: formEnd, isVisible: atFormEnd } = useViewportPosition();
  const saveIssuesId = useId();

  const catalogNames = new Map(
    allIngredients.map(({ id, name }) => [id, name]),
  );

  const form = useForm<RecipeFormModel>({
    defaultValues: draft ?? convertRecipeToRecipeForm(recipe),
    onSubmit: async ({ value }) => {
      await onSubmitHandler(value);
    },
  });

  const onSubmitHandler = async (value: RecipeFormModel) => {
    if (recipeIssues(value, catalogNames).length) return;
    try {
      await onSubmit?.(value);
      if (recipe) form.reset();
    } catch (error) {
      console.log(error);
    }
  };

  const isCreating = recipe === undefined;
  const submitLabels = draft
    ? { idle: "Save recipe", pending: "Saving…" }
    : isCreating
    ? { idle: "Create", pending: "Creating…" }
    : { idle: "Update", pending: "Updating…" };

  const sectionValidators = (sections: InstructionSectionFormModel[]) => {
    const hasInvalidSection = sections.some(
      (section) =>
        section.steps.length === 0 ||
        section.steps.some((step) => step.content.trim() === ""),
    );

    return hasInvalidSection
      ? "Each section needs at least one non-empty step"
      : undefined;
  };

  const renderSaveAction = (docked: boolean) => (
    <form.Subscribe>
      {({ canSubmit, isSubmitting, isTouched, isDirty, values }) => {
        const announce = docked || !showSaveFooter;
        const issues = isOpeningRecipe
          ? []
          : recipeIssues(values, catalogNames);
        const showIssues = (Boolean(draft) || isTouched) && issues.length > 0;
        const action = isOpeningRecipe ? (
          <p
            role={announce ? "status" : undefined}
            className="py-2 text-sm text-foreground"
          >
            Recipe saved. Opening…
          </p>
        ) : (
          <Button
            type="submit"
            disabled={
              isLoading ||
              !canSubmit ||
              isSubmitting ||
              (!draft && (!isTouched || !isDirty)) ||
              isOpen ||
              issues.length > 0
            }
          >
            {isSubmitting ? submitLabels.pending : submitLabels.idle}
          </Button>
        );

        if (docked) {
          return (
            <div className="grid items-center gap-2 sm:flex sm:justify-between sm:gap-4">
              {showIssues ? (
                <div
                  className="min-w-0 text-sm text-destructive"
                  aria-live="polite"
                >
                  <p>{issues[0]}</p>
                  {issues.length > 1 ? (
                    <a className="underline" href={`#${saveIssuesId}`}>
                      View all {issues.length} issues
                    </a>
                  ) : null}
                </div>
              ) : null}
              <div className="grid sm:ml-auto sm:shrink-0">{action}</div>
            </div>
          );
        }

        return (
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div ref={topSaveAction}>{action}</div>
            {showIssues ? (
              <ul
                id={saveIssuesId}
                className="scroll-mt-24 text-sm text-destructive"
                aria-live={announce ? "polite" : undefined}
              >
                {issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      }}
    </form.Subscribe>
  );

  const recipeForm = (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (isOpen || isLoading) return;

        void form.handleSubmit();
      }}
      className="w-full space-y-2"
    >
      <div className="relative mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-forked-accent">
              Your recipe desk
            </p>
            <h1 className="text-headline text-foreground">
              {isCreating ? "Add a recipe" : "Edit recipe"}
            </h1>
            <p className="mt-3 max-w-xl text-forked-secondary-foreground">
              Start with the essentials, then add the details that make it
              yours.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isCreating && (
              <Button type="button" variant={"secondary"} onClick={onCancel}>
                <>Cancel</>
              </Button>
            )}
            {renderSaveAction(false)}
          </div>
        </div>

        {draft?.sourceUrl ? (
          <p className="text-sm text-forked-secondary-foreground">
            Review the imported draft before saving.{" "}
            <a
              href={draft.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Open original recipe
            </a>
          </p>
        ) : null}

        <Separator />

        <Card variant="surface">
          <CardHeader>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-forked-accent">
              01 · Start here
            </p>
            <CardTitle>The essentials</CardTitle>
            <p className="text-sm leading-relaxed text-forked-secondary-foreground">
              Give this recipe a name, a little context, and the timing people
              need.
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <form.Field
                  name="name"
                  validators={{
                    onChange: ({ value }) =>
                      value.trim() === "" ? "Please enter a recipe name" : undefined,
                  }}
                >
                  {(field) => (
                    <>
                      <label htmlFor={field.name} className="font-bold">
                        Recipe Name
                      </label>
                      <div className="mt-2">
                        <Input
                          type="text"
                          id={field.name}
                          size="lg"
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </div>
                      {field.state.meta.errors ? (
                        <p className="mt-2 text-red-400">
                          {field.state.meta.errors.join(", ")}
                        </p>
                      ) : null}
                    </>
                  )}
                </form.Field>
              </div>

            <div>
              <form.Field name="sourceUrl">
                {(field) => {
                  const invalid =
                    Boolean(field.state.value?.trim()) &&
                    !RecipeUrlSchema.safeParse(field.state.value).success;
                  return (
                    <>
                      <label htmlFor={field.name} className="font-bold">
                        Source URL (optional)
                      </label>
                      <div className="mt-2">
                      <Input
                        size="lg"
                        type="url"
                        id={field.name}
                        name={field.name}
                        maxLength={2048}
                        placeholder="https://example.com/recipe"
                        value={field.state.value ?? ""}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        aria-invalid={invalid}
                        aria-describedby={
                          invalid ? "source-url-error" : undefined
                        }
                      />
                      </div>
                      {invalid ? (
                        <p
                          id="source-url-error"
                          className="mt-2 text-sm text-destructive"
                        >
                          Enter a valid public recipe URL.
                        </p>
                      ) : null}
                    </>
                  );
                }}
              </form.Field>
            </div>

              <div>
                <form.Field name="categories">
                  {(field) => (
                    <>
                      <label className="font-bold">Recipe Categories</label>
                      <div className="mt-2">
                        <Combobox
                          aria-label="Recipe Categories"
                          options={[
                            ...(categories ?? []).map(categoryToOption),
                          ]}
                          selected={(field.state.value ?? []).map(
                            categoryToOption,
                          )}
                          onChange={(value: OptionType[]) =>
                            field.setValue(value.map(optionToCategory))
                          }
                          placeholder="Select a Category..."
                        />
                      </div>
                    </>
                  )}
                </form.Field>
              </div>

              <div>
                <form.Field name="description">
                  {(field) => (
                    <>
                      <label htmlFor={field.name} className="font-bold">
                        Recipe Description
                      </label>
                      <div className="mt-2">
                        <Textarea
                          id={field.name}
                          name={field.name}
                          size="lg"
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </form.Field>
              </div>

              <div className="flex w-full flex-col gap-4 md:flex-row md:gap-3">
                <div className="flex-1">
                  <form.Field name="servings">
                    {(field) => (
                      <div className="flex-1">
                        <label htmlFor={field.name} className="font-bold">
                          Servings
                        </label>
                        <div className="mt-2">
                          <Input
                            type="number"
                            id={field.name}
                            name={field.name}
                            placeholder="Servings"
                            size="lg"
                            value={field.state.value ?? ""}
                            onChange={(e) => {
                              const newValue =
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value);
                              field.handleChange(newValue);
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </form.Field>
                </div>
                <div className="flex-1">
                  <form.Field name="prepTime">
                    {(field) => (
                      <div className="flex-1">
                        <label htmlFor={field.name} className="font-bold">
                          Prep time (min)
                        </label>
                        <div className="mt-2">
                          <Input
                            type="number"
                            id={field.name}
                            name={field.name}
                            placeholder="Prep time"
                            size="lg"
                            value={field.state.value ?? ""}
                            onChange={(e) => {
                              const newValue =
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value);
                              field.handleChange(newValue);
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </form.Field>
                </div>
                <div className="flex-1">
                  <form.Field name="cookTime">
                    {(field) => (
                      <div className="flex-1">
                        <label htmlFor={field.name} className="font-bold">
                          Cook time (min)
                        </label>
                        <div className="mt-2">
                          <Input
                            type="number"
                            id={field.name}
                            name={field.name}
                            placeholder="Cook time"
                            size="lg"
                            value={field.state.value ?? ""}
                            onChange={(e) => {
                              const newValue =
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value);
                              field.handleChange(newValue);
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </form.Field>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card variant="surface">
          <CardHeader>
            <CardTitle size="sm">Nutrition details</CardTitle>
            <span className="text-sm text-forked-secondary-foreground">
              Optional
            </span>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="min-w-0">
                <form.Field name="calories">
                  {(field) => (
                    <div className="min-w-0">
                      <label htmlFor={field.name} className="font-bold">
                        Calories (kcal)
                      </label>
                      <div className="mt-2">
                        <Input
                          type="number"
                          id={field.name}
                          name={field.name}
                          placeholder="Calories (kcal)"
                          size="lg"
                          value={field.state.value ?? ""}
                          onChange={(e) => {
                            const newValue =
                              e.target.value === ""
                                ? null
                                : Number(e.target.value);
                            field.handleChange(newValue);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>
              </div>
              <div className="min-w-0">
                <form.Field name="protein">
                  {(field) => (
                    <div className="min-w-0">
                      <label htmlFor={field.name} className="font-bold">
                        Protein (g)
                      </label>
                      <div className="mt-2">
                        <Input
                          type="number"
                          id={field.name}
                          name={field.name}
                          placeholder="Protein (g)"
                          size="lg"
                          value={field.state.value ?? ""}
                          onChange={(e) => {
                            const newValue =
                              e.target.value === ""
                                ? null
                                : Number(e.target.value);
                            field.handleChange(newValue);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>
              </div>
              <div className="min-w-0">
                <form.Field name="carbs">
                  {(field) => (
                    <div className="min-w-0">
                      <label htmlFor={field.name} className="font-bold">
                        Carbs (g)
                      </label>
                      <div className="mt-2">
                        <Input
                          type="number"
                          id={field.name}
                          name={field.name}
                          placeholder="Carbs (g)"
                          size="lg"
                          value={field.state.value ?? ""}
                          onChange={(e) => {
                            const newValue =
                              e.target.value === ""
                                ? null
                                : Number(e.target.value);
                            field.handleChange(newValue);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>
              </div>
              <div className="min-w-0">
                <form.Field name="fat">
                  {(field) => (
                    <div className="min-w-0">
                      <label htmlFor={field.name} className="font-bold">
                        Fat (g)
                      </label>
                      <div className="mt-2">
                        <Input
                          type="number"
                          id={field.name}
                          name={field.name}
                          placeholder="Fat (g)"
                          size="lg"
                          value={field.state.value ?? ""}
                          onChange={(e) => {
                            const newValue =
                              e.target.value === ""
                                ? null
                                : Number(e.target.value);
                            field.handleChange(newValue);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </form.Field>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <RecipeIngredientSections
              form={form}
              allIngredients={allIngredients}
              catalogNames={catalogNames}
              isEditorOpen={isOpen}
              setIsEditorOpen={setIsOpen}
              showOriginalLines={Boolean(draft)}
            />
          </div>

          <div className="lg:col-span-2">
            <form.Field
              name="instructionSections"
              mode="array"
              validators={{
                onChange: ({ value }) => sectionValidators(value),
                onBlur: ({ value }) => sectionValidators(value),
              }}
            >
              {(field) => (
                <>
                  <Card variant="surface">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-4">
                        <CardTitle size="lg">Instructions</CardTitle>
                        <Button
                          size="icon"
                          disabled={field.state.meta.errors?.length > 0}
                          variant="ghost"
                          onClick={(e) => {
                            e.preventDefault();
                            field.pushValue({
                              id: undefined,
                              name: "",
                              order: field.state.value?.length ?? 0,
                              steps: [],
                            });
                          }}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-6">
                        {(field.state.value ?? []).map(
                          (_section, sectionIndex) => (
                            <div
                              key={`instructionSections[${sectionIndex}]`}
                              className="space-y-4 rounded-md border border-border p-4"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <form.Field
                                  name={`instructionSections[${sectionIndex}].name`}
                                >
                                  {(sectionNameField) => (
                                    <Input
                                      type="text"
                                      id={sectionNameField.name}
                                      name={sectionNameField.name}
                                      size="lg"
                                      value={sectionNameField.state.value}
                                      onBlur={sectionNameField.handleBlur}
                                      onChange={(e) =>
                                        sectionNameField.handleChange(
                                          e.target.value,
                                        )
                                      }
                                      placeholder="Section name (optional)"
                                      aria-label="Section name"
                                    />
                                  )}
                                </form.Field>
                                <Button
                                  variant={"ghost"}
                                  size="icon"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    void field.validate("change");
                                    void field.removeValue(sectionIndex);
                                  }}
                                >
                                  <IoClose />
                                </Button>
                              </div>

                              <form.Field
                                name={`instructionSections[${sectionIndex}].steps`}
                                mode="array"
                                validators={{
                                  onChange: ({ value }) => {
                                    if (!value?.length)
                                      return "Add at least one step";
                                    if (
                                      value.some((s) => s.content.trim() === "")
                                    )
                                      return "Empty step";
                                    return undefined;
                                  },
                                  onBlur: ({ value }) => {
                                    if (!value?.length)
                                      return "Add at least one step";
                                    if (
                                      value.some((s) => s.content.trim() === "")
                                    )
                                      return "Empty step";
                                    return undefined;
                                  },
                                }}
                              >
                                {(stepsField) => (
                                  <div className="space-y-4">
                                    <div className="flex justify-end">
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          stepsField.pushValue({
                                            id: undefined,
                                            content: "",
                                            order:
                                              stepsField.state.value?.length ??
                                              0,
                                          });
                                        }}
                                      >
                                        <Plus className="h-4 w-4" />
                                      </Button>
                                    </div>
                                    <ul className="list-inside list-decimal space-y-4">
                                      {(stepsField.state.value ?? []).map(
                                        (_, stepIndex) => (
                                          <form.Field
                                            key={`instructionSections[${sectionIndex}].steps[${stepIndex}].content`}
                                            name={`instructionSections[${sectionIndex}].steps[${stepIndex}].content`}
                                            validators={{
                                              onBlur: ({ value }) =>
                                                value === ""
                                                  ? "Please enter a step"
                                                  : undefined,
                                              onChange: ({ value }) =>
                                                value === ""
                                                  ? "Please enter a step"
                                                  : undefined,
                                            }}
                                          >
                                            {(stepField) => (
                                              <div className="flex gap-3">
                                                <div className="flex flex-1 flex-col gap-2">
                                                  <div className="flex w-full items-center justify-between">
                                                    <p className="text-sm">
                                                      {stepIndex + 1}.
                                                    </p>
                                                    <Button
                                                      variant={"ghost"}
                                                      size="icon"
                                                      onClick={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        void stepsField.removeValue(
                                                          stepIndex,
                                                        );
                                                        void field.validate(
                                                          "change",
                                                        );
                                                      }}
                                                    >
                                                      <IoClose />
                                                    </Button>
                                                  </div>
                                                  <Textarea
                                                    name={`instructionSections[${sectionIndex}].steps[${stepIndex}].content`}
                                                    id={`instructionSections[${sectionIndex}].steps[${stepIndex}].content`}
                                                    size="lg"
                                                    aria-invalid={
                                                      stepField.state.meta
                                                        .errors.length > 0
                                                    }
                                                    value={
                                                      stepField.state.value
                                                    }
                                                    onChange={(e) => {
                                                      stepField.handleChange(
                                                        e.target.value,
                                                      );
                                                      void form.validateField(
                                                        "instructionSections",
                                                        "change",
                                                      );

                                                      void stepsField.validate(
                                                        "change",
                                                      );
                                                    }}
                                                    onBlur={() => {
                                                      stepField.handleBlur();
                                                      void form.validateField(
                                                        "instructionSections",
                                                        "blur",
                                                      );

                                                      void stepsField.validate(
                                                        "blur",
                                                      );
                                                    }}
                                                    placeholder="Step instructions"
                                                    aria-label="Step instructions"
                                                  />
                                                </div>
                                              </div>
                                            )}
                                          </form.Field>
                                        ),
                                      )}
                                    </ul>
                                  </div>
                                )}
                              </form.Field>
                            </div>
                          ),
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </form.Field>
          </div>
        </div>
        {showSaveFooter ? (
          <div className="pointer-events-none sticky bottom-0 z-30 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div
              className={`pointer-events-auto p-2 transition duration-300 ease-in-out motion-reduce:transition-none ${
                atFormEnd ? "border border-transparent" : "frosted-bar"
              }`}
            >
              {renderSaveAction(true)}
            </div>
          </div>
        ) : null}
        <div
          ref={formEnd}
          aria-hidden="true"
          className="absolute bottom-0 h-px w-px"
        />
      </div>
    </form>
  );

  if (!renderBeforeForm) return recipeForm;

  return (
    <>
      <form.Subscribe<boolean> selector={({ isDirty }) => isDirty}>
        {renderBeforeForm}
      </form.Subscribe>
      <FieldSet
        disabled={isLoading}
        aria-label="Recipe details"
        className="min-w-0"
      >
        {recipeForm}
      </FieldSet>
    </>
  );
};

export default RecipeForm;
