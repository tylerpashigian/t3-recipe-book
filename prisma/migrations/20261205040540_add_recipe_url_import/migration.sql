-- Apply the schema and backfill atomically as one PostgreSQL statement.
DO $migration$
DECLARE
    unresolved RECORD;
    collision RECORD;
BEGIN
    -- Add the new line fields before enforcing them on legacy rows.
    ALTER TABLE "IngredientInRecipe"
        ADD COLUMN "id" TEXT,
        ADD COLUMN "order" INTEGER,
        ADD COLUMN "sectionId" TEXT;

    -- AlterTable
    ALTER TABLE "Recipe" ADD COLUMN     "sourceUrl" TEXT;

    -- CreateTable
    CREATE TABLE "RecipeImportUsage" (
        "userId" TEXT NOT NULL,
        "monthStart" DATE NOT NULL,
        "savedCount" INTEGER NOT NULL DEFAULT 0,

        CONSTRAINT "RecipeImportUsage_pkey" PRIMARY KEY ("userId","monthStart")
    );

    -- CreateTable
    CREATE TABLE "RecipeImportReceipt" (
        "id" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "expiresAt" TIMESTAMP(3) NOT NULL,
        "usedAt" TIMESTAMP(3),

        CONSTRAINT "RecipeImportReceipt_pkey" PRIMARY KEY ("id")
    );

    -- CreateTable
    CREATE TABLE "RecipeImportRateLimit" (
        "key" TEXT NOT NULL,
        "windowStart" TIMESTAMP(3) NOT NULL,
        "attempts" INTEGER NOT NULL,

        CONSTRAINT "RecipeImportRateLimit_pkey" PRIMARY KEY ("key")
    );

    -- CreateTable
    CREATE TABLE "RecipeIngredientSection" (
        "id" TEXT NOT NULL,
        "recipeId" TEXT NOT NULL,
        "name" TEXT NOT NULL DEFAULT '',
        "order" INTEGER NOT NULL,

        CONSTRAINT "RecipeIngredientSection_pkey" PRIMARY KEY ("id")
    );

    -- Existing recipes had flat ingredient lists and no saved ingredient order.
    INSERT INTO "RecipeIngredientSection" ("id", "recipeId", "name", "order")
    SELECT gen_random_uuid()::text, "id", '', 0
    FROM "Recipe";

    -- Some legacy edits changed the line name without updating its catalog ID.
    -- Keep an agreeing ID or recover an exact, unambiguous catalog match.
    CREATE TEMP TABLE "_RecipeIngredientBackfill" ON COMMIT DROP AS
    WITH catalog AS (
        SELECT "id", lower(btrim(regexp_replace("name", '[[:space:]]+', ' ', 'g'))) AS normalized_name
        FROM "Ingredient"
    ), unique_matches AS (
        SELECT normalized_name, min("id") AS "id"
        FROM catalog
        GROUP BY normalized_name
        HAVING count(*) = 1
    ), legacy AS (
        SELECT "recipeId", "ingredientId", "name",
               lower(btrim(regexp_replace("name", '[[:space:]]+', ' ', 'g'))) AS normalized_name
        FROM "IngredientInRecipe"
    )
    SELECT legacy."recipeId", legacy."ingredientId" AS old_ingredient_id,
           legacy."name" AS legacy_name, section."id" AS section_id,
           gen_random_uuid()::text AS line_id,
           CASE WHEN current_match.normalized_name = legacy.normalized_name
               THEN legacy."ingredientId"
               ELSE unique_matches."id"
           END AS ingredient_id,
           (row_number() OVER (
               PARTITION BY legacy."recipeId"
               ORDER BY legacy.normalized_name, legacy."ingredientId"
           ) - 1)::integer AS line_order
    FROM legacy
    JOIN "RecipeIngredientSection" AS section ON section."recipeId" = legacy."recipeId"
    JOIN catalog AS current_match ON current_match."id" = legacy."ingredientId"
    LEFT JOIN unique_matches ON unique_matches.normalized_name = legacy.normalized_name;

    -- Stop before discarding legacy names or merging distinct amounts and notes.
    SELECT "recipeId", legacy_name INTO unresolved
    FROM "_RecipeIngredientBackfill"
    WHERE ingredient_id IS NULL
    ORDER BY "recipeId", old_ingredient_id
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'Legacy ingredient % on recipe % has no unique catalog match',
            quote_literal(unresolved.legacy_name), unresolved."recipeId";
    END IF;

    SELECT "recipeId", ingredient_id INTO collision
    FROM "_RecipeIngredientBackfill"
    GROUP BY "recipeId", ingredient_id
    HAVING count(*) > 1
    ORDER BY "recipeId", ingredient_id
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION 'Multiple legacy lines on recipe % resolve to catalog ingredient %',
            collision."recipeId", collision.ingredient_id;
    END IF;

    -- Keep the existing primary key as the replica identity during the backfill.
    UPDATE "IngredientInRecipe" AS line
    SET "id" = backfill.line_id,
        "sectionId" = backfill.section_id,
        "order" = backfill.line_order
    FROM "_RecipeIngredientBackfill" AS backfill
    WHERE line."recipeId" = backfill."recipeId"
      AND line."ingredientId" = backfill.old_ingredient_id;

    -- Catalog IDs may swap within a recipe. Switch the primary key before remapping them.
    ALTER TABLE "IngredientInRecipe"
        ALTER COLUMN "id" SET NOT NULL,
        ALTER COLUMN "order" SET NOT NULL,
        ALTER COLUMN "sectionId" SET NOT NULL,
        DROP CONSTRAINT "IngredientInRecipe_pkey",
        ADD CONSTRAINT "IngredientInRecipe_pkey" PRIMARY KEY ("id");

    UPDATE "IngredientInRecipe" AS line
    SET "ingredientId" = backfill.ingredient_id
    FROM "_RecipeIngredientBackfill" AS backfill
    WHERE line."id" = backfill.line_id
      AND line."ingredientId" <> backfill.ingredient_id;

    ALTER TABLE "IngredientInRecipe" DROP COLUMN "name";

    -- CreateIndex
    CREATE INDEX "RecipeImportReceipt_userId_idx" ON "RecipeImportReceipt"("userId");

    -- CreateIndex
    CREATE INDEX "RecipeIngredientSection_recipeId_order_idx" ON "RecipeIngredientSection"("recipeId", "order");

    -- CreateIndex
    CREATE UNIQUE INDEX "RecipeIngredientSection_id_recipeId_key" ON "RecipeIngredientSection"("id", "recipeId");

    -- CreateIndex
    CREATE INDEX "IngredientInRecipe_ingredientId_recipeId_idx" ON "IngredientInRecipe"("ingredientId", "recipeId");

    -- CreateIndex
    CREATE INDEX "IngredientInRecipe_recipeId_order_idx" ON "IngredientInRecipe"("recipeId", "order");

    -- CreateIndex
    CREATE UNIQUE INDEX "IngredientInRecipe_sectionId_ingredientId_key" ON "IngredientInRecipe"("sectionId", "ingredientId");

    -- AddForeignKey
    ALTER TABLE "RecipeImportUsage" ADD CONSTRAINT "RecipeImportUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

    -- AddForeignKey
    ALTER TABLE "RecipeImportReceipt" ADD CONSTRAINT "RecipeImportReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

    -- AddForeignKey
    ALTER TABLE "IngredientInRecipe" ADD CONSTRAINT "IngredientInRecipe_sectionId_recipeId_fkey" FOREIGN KEY ("sectionId", "recipeId") REFERENCES "RecipeIngredientSection"("id", "recipeId") ON DELETE CASCADE ON UPDATE CASCADE;

    -- AddForeignKey
    ALTER TABLE "RecipeIngredientSection" ADD CONSTRAINT "RecipeIngredientSection_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END;
$migration$;
