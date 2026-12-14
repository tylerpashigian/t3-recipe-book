import { type IngredientFormModel, type Ingredient } from "./ingredient";

export const maxRecipeIngredients = 150;
export const maxIngredientSections = 150;

export type FullRecipe = {
  recipe: Recipe;
  author: Author;
};

export type RecipeSummary = {
  id: string;
  name: string;
  description: string;
  servings?: number | null;
  prepTime?: number | null;
  cookTime?: number | null;
  categories: Category[];
  favoriteCount: number;
};

export type Recipe = {
  id: string;
  name: string;
  description: string;
  sourceUrl?: string | null;
  ingredients: Ingredient[];
  ingredientSections: IngredientSection[];
  instructionSections: InstructionSection[];
  servings?: number | null;
  prepTime?: number | null;
  cookTime?: number | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  categories: Category[];
  isFavorited: boolean;
  favoriteCount: number;
};

export type RecipeFormModel = {
  id?: string | null;
  name: string;
  categories: Category[];
  description: string;
  sourceUrl?: string | null;
  servings?: number | null;
  prepTime?: number | null;
  cookTime?: number | null;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  instructionSections: InstructionSectionFormModel[];
  ingredients: IngredientFormModel[];
  ingredientSections: IngredientSection[];
};

export type IngredientSection = {
  id: string;
  name: string;
  order: number;
};

export const defaultIngredientSection: IngredientSection = {
  id: "default",
  name: "",
  order: 0,
};

export type InstructionStepFormModel = {
  id?: string | null;
  content: string;
  order: number;
};

export type InstructionSectionFormModel = {
  id?: string | null;
  name: string;
  order: number;
  steps: InstructionStepFormModel[];
};

export type Category = {
  id: string;
  name: string;
};

export type InstructionStep = {
  id: string;
  content: string;
  order: number;
};

export type InstructionSection = {
  id: string;
  name: string;
  order: number;
  steps: InstructionStep[];
};

export type Author = {
  id: string;
  name?: string | null;
  profilePicture?: string | null;
  username?: string | null;
};
