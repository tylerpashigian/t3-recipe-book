import { useState, type Dispatch, type SetStateAction } from "react";
import { type useForm } from "@tanstack/react-form";
import { Plus, Sparkles } from "lucide-react";
import { IoClose } from "react-icons/io5";
import { MdOutlineEdit } from "react-icons/md";
import toast from "react-hot-toast";

import { Button } from "~/components/UI/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/UI/card";
import { Input } from "~/components/UI/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/UI/select";
import {
  type IngredientFormModel,
  type IngredientSummary,
} from "~/models/ingredient";
import {
  maxIngredientSections,
  maxRecipeIngredients,
  type RecipeFormModel,
} from "~/models/recipe";
import { toFirstLetterUppercase } from "~/utils/string";
import IngredientForm from "./ingredient-form";
import IngredientPopover from "./ingredient-popover";
import { formatIngredientAmount } from "./utils/ingredient-display";

type Props = {
  form: ReturnType<typeof useForm<RecipeFormModel>>;
  allIngredients: IngredientSummary[];
  catalogNames: ReadonlyMap<string, string>;
  isEditorOpen: boolean;
  setIsEditorOpen: Dispatch<SetStateAction<boolean>>;
  showOriginalLines: boolean;
};

const normalizeName = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase();

export function ingredientSectionIssues(
  { ingredients, ingredientSections }: RecipeFormModel,
  catalogNames: ReadonlyMap<string, string>,
) {
  const issues: string[] = [];
  if (ingredients.length > maxRecipeIngredients) {
    issues.push(
      `Remove ingredients to stay within the limit of ${maxRecipeIngredients} per recipe.`,
    );
  }
  if (ingredientSections.length > maxIngredientSections) {
    issues.push(
      `Remove ingredient sections to stay within the limit of ${maxIngredientSections} per recipe.`,
    );
  }
  const sectionNames = new Map(
    ingredientSections.map(({ id, name }) => [id, normalizeName(name)]),
  );
  const catalogIdsByName = new Map<string, string>();
  for (const [id, name] of catalogNames) {
    const key = normalizeName(name);
    if (!catalogIdsByName.has(key)) catalogIdsByName.set(key, id);
  }

  if (ingredients.some(({ sectionId }) => !sectionNames.has(sectionId))) {
    issues.push("Choose a section for every ingredient.");
  }
  if (ingredientSections.filter(({ name }) => !name.trim()).length > 1) {
    issues.push("Name the additional ingredient sections.");
  }

  const occurrences = new Map<string, { name: string; sectionIds: string[] }>();
  for (const ingredient of ingredients) {
    const name = ingredient.ingredientId
      ? catalogNames.get(ingredient.ingredientId) ?? ingredient.name
      : ingredient.newIngredientName;
    if (!name) continue;

    const normalized = normalizeName(name);
    const key =
      ingredient.ingredientId ??
      catalogIdsByName.get(normalized) ??
      `new:${normalized}`;
    const entry = occurrences.get(key);
    if (entry) entry.sectionIds.push(ingredient.sectionId);
    else occurrences.set(key, { name, sectionIds: [ingredient.sectionId] });
  }

  for (const { name, sectionIds } of occurrences.values()) {
    if (sectionIds.length < 2) continue;
    const uniqueSectionIds = new Set(sectionIds);
    if (uniqueSectionIds.size < sectionIds.length) {
      issues.push(
        `Use ${toFirstLetterUppercase(name)} only once per ingredient section.`,
      );
    }
    if (uniqueSectionIds.size < 2) continue;

    const names = [...uniqueSectionIds].map((id) => sectionNames.get(id));
    if (names.some((name) => !name) || new Set(names).size < names.length) {
      issues.push(
        `Give each section using ${toFirstLetterUppercase(
          name,
        )} a different name.`,
      );
    }
  }

  return issues;
}

export default function RecipeIngredientSections({
  form,
  allIngredients,
  catalogNames,
  isEditorOpen,
  setIsEditorOpen,
  showOriginalLines,
}: Props) {
  const [editor, setEditor] = useState<{
    index: number;
    original?: IngredientFormModel;
  } | null>(null);
  const [editingSections, setEditingSections] = useState(() =>
    form.state.values.ingredientSections.some(({ name }) =>
      Boolean(name.trim()),
    ),
  );

  function addIngredient(sectionId: string) {
    const index = form.state.values.ingredients.length;
    form.pushFieldValue("ingredients", {
      sectionId,
      name: "",
      quantity: null,
      unit: null,
      notes: null,
    });
    setEditor({ index });
    setIsEditorOpen(true);
  }

  function removeIngredient(index: number) {
    void form.removeFieldValue("ingredients", index).catch(() => {
      toast.error("Error deleting ingredient");
    });
  }

  function cancelIngredientEdit() {
    if (!editor) return;
    if (editor.original) {
      void form.replaceFieldValue("ingredients", editor.index, editor.original);
    } else {
      removeIngredient(editor.index);
    }
    setEditor(null);
  }

  function applyIngredientEdit() {
    if (!editor) return;
    const { index, original } = editor;
    const ingredient = form.state.values.ingredients[index];
    if (
      ingredient?.suggestedIngredientId &&
      original &&
      (ingredient.ingredientId !== original.ingredientId ||
        ingredient.newIngredientName !== original.newIngredientName ||
        ingredient.quantity !== original.quantity ||
        ingredient.unit !== original.unit ||
        ingredient.notes !== original.notes)
    ) {
      form.setFieldValue(
        `ingredients[${index}].suggestedIngredientId`,
        undefined,
      );
    }
    setIsEditorOpen(false);
    setEditor(null);
  }

  return (
    <>
      <form.Subscribe
        selector={({ values }) =>
          [values.ingredientSections, values.ingredients] as const
        }
      >
        {([sections, ingredients]) => {
          const showGroups = editingSections || sections.length > 1;
          const firstSection = sections[0];
          const rowsBySection = new Map<
            string,
            { ingredient: IngredientFormModel; index: number }[]
          >();
          ingredients.forEach((ingredient, index) => {
            const rows = rowsBySection.get(ingredient.sectionId) ?? [];
            rows.push({ ingredient, index });
            rowsBySection.set(ingredient.sectionId, rows);
          });

          return (
            <Card variant="surface">
              <CardHeader>
              <div className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle size="lg">
                  Ingredients
                </CardTitle>
                {!showGroups && firstSection ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addIngredient(firstSection.id)}
                  >
                    <Plus aria-hidden="true" className="mr-1 h-4 w-4" /> Add
                    ingredient
                  </Button>
                ) : null}
              </div>
              </CardHeader>
              <CardContent>
              <div className="space-y-4">
                {sections.map((section, sectionIndex) => {
                  const rows = rowsBySection.get(section.id) ?? [];
                  return (
                    <div
                      key={section.id}
                      className={
                        showGroups
                          ? "space-y-3 rounded-md border border-border p-3"
                          : "space-y-3"
                      }
                    >
                      {showGroups ? (
                        <div className="flex items-center gap-2">
                          <form.Field
                            name={`ingredientSections[${sectionIndex}].name`}
                          >
                            {(field) => (
                              <Input
                                aria-label={`Ingredient section ${
                                  sectionIndex + 1
                                } name`}
                                placeholder="Section name"
                                maxLength={250}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(event) =>
                                  field.handleChange(event.target.value)
                                }
                              />
                            )}
                          </form.Field>
                          {sections.length > 1 && !rows.length ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ingredient section ${
                                section.name.trim() || sectionIndex + 1
                              }`}
                              onClick={() => {
                                const remaining = sections
                                  .filter(({ id }) => id !== section.id)
                                  .map((remainingSection, order) => ({
                                    ...remainingSection,
                                    order,
                                  }));
                                form.setFieldValue(
                                  "ingredientSections",
                                  remaining,
                                );
                                if (
                                  remaining.length === 1 &&
                                  !remaining[0]?.name.trim()
                                ) {
                                  setEditingSections(false);
                                }
                              }}
                            >
                              <IoClose aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                      {rows.map(({ ingredient, index }) => {
                        const match = ingredient.ingredientId
                          ? catalogNames.get(ingredient.ingredientId)
                          : undefined;
                        const name = toFirstLetterUppercase(
                          match ??
                            ingredient.newIngredientName ??
                            ingredient.name,
                        );
                        const quantity = formatIngredientAmount(ingredient);
                        const needsMatch =
                          !ingredient.ingredientId &&
                          !ingredient.newIngredientName?.trim();
                        return (
                          <div
                            className="space-y-2"
                            key={ingredient.lineId ?? index}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="min-w-0 break-words text-sm font-medium text-foreground">
                                {name}
                                {quantity ? ` (${quantity})` : null}
                                {ingredient.ingredientId &&
                                ingredient.ingredientId ===
                                  ingredient.suggestedIngredientId ? (
                                  <>
                                    {" "}
                                    <span
                                      role="img"
                                      aria-label="Recommendation"
                                      title="Recommendation"
                                      className="inline-block align-middle text-muted-foreground"
                                    >
                                      <Sparkles
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5"
                                      />
                                    </span>
                                  </>
                                ) : null}
                              </p>
                              <div className="flex shrink-0">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Edit ingredient ${name}`}
                                  onClick={() => {
                                    setEditor({ index, original: ingredient });
                                    setIsEditorOpen(true);
                                  }}
                                >
                                  <MdOutlineEdit aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Remove ingredient ${name}`}
                                  onClick={() => removeIngredient(index)}
                                >
                                  <IoClose aria-hidden="true" />
                                </Button>
                              </div>
                            </div>
                            {ingredient.notes?.trim() ? (
                              <p className="whitespace-pre-wrap break-words text-xs text-muted-foreground">
                                {ingredient.notes}
                              </p>
                            ) : null}
                            {showOriginalLines && ingredient.originalLine ? (
                              <p className="break-words text-xs text-muted-foreground">
                                Original: {ingredient.originalLine}
                              </p>
                            ) : null}
                            {needsMatch ? (
                              <p className="text-sm font-semibold text-destructive">
                                Needs match
                              </p>
                            ) : ingredient.newIngredientName ? (
                              <p className="text-sm text-forked-secondary-foreground">
                                Add on save
                              </p>
                            ) : null}
                            <div className="flex flex-wrap gap-2 empty:hidden">
                              {ingredient.alternativeIngredientIds?.map(
                                (id) => {
                                  const alternative = catalogNames.get(id);
                                  if (
                                    !alternative ||
                                    id === ingredient.ingredientId
                                  )
                                    return null;
                                  return (
                                    <Button
                                      key={id}
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      wrap
                                      onClick={() =>
                                        void form.replaceFieldValue(
                                          "ingredients",
                                          index,
                                          {
                                            ...ingredient,
                                            ingredientId: id,
                                            suggestedIngredientId: undefined,
                                            newIngredientName: undefined,
                                            name: alternative,
                                          },
                                        )
                                      }
                                    >
                                      Use {toFirstLetterUppercase(alternative)}
                                    </Button>
                                  );
                                },
                              )}
                            </div>
                            {sections.length > 1 ? (
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                <span>Move to section</span>
                                <Select
                                  value={section.id}
                                  onValueChange={(sectionId) => {
                                    form.setFieldValue(
                                      "ingredients",
                                      (lines) => [
                                        ...lines.filter(
                                          (_, lineIndex) =>
                                            lineIndex !== index,
                                        ),
                                        { ...ingredient, sectionId },
                                      ],
                                    );
                                  }}
                                >
                                  <SelectTrigger
                                    size="sm"
                                    aria-label={`Move ${name} to section`}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {sections.map(({ id, name }) => (
                                      <SelectItem key={id} value={id}>
                                        {name.trim() || "Unnamed section"}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                      {showGroups ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Add ingredient to ${
                            section.name.trim() || `section ${sectionIndex + 1}`
                          }`}
                          onClick={() => addIngredient(section.id)}
                        >
                          <Plus aria-hidden="true" className="mr-1 h-4 w-4" />{" "}
                          Add ingredient
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    form.pushFieldValue("ingredientSections", {
                      id: crypto.randomUUID(),
                      name: "",
                      order: sections.length,
                    });
                    setEditingSections(true);
                  }}
                >
                  <Plus aria-hidden="true" className="mr-1 h-4 w-4" /> Add
                  ingredient section
                </Button>
              </div>
              </CardContent>
            </Card>
          );
        }}
      </form.Subscribe>

      <IngredientPopover
        isOpen={isEditorOpen}
        setIsOpen={setIsEditorOpen}
        onCancel={cancelIngredientEdit}
      >
        <IngredientForm
          key={editor?.index}
          allIngredients={allIngredients}
          i={editor?.index ?? null}
          form={form}
          onEditIngredient={applyIngredientEdit}
        />
      </IngredientPopover>
    </>
  );
}
