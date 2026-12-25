import { requireUser } from "~/server/auth/require-user";
import CreateRecipeForm from "./create-recipe-form";

export const metadata = { title: "Create Recipe" };

export default async function CreateRecipe({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value])
      query.append(key, item);
  }
  const user = await requireUser(
    query.size ? "/recipe/create?" + query.toString() : "/recipe/create",
  );
  return <CreateRecipeForm userId={user.id} />;
}
