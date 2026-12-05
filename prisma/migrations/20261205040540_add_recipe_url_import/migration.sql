/*
  Warnings:

  - The primary key for the `IngredientInRecipe` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `name` on the `IngredientInRecipe` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[sectionId,ingredientId]` on the table `IngredientInRecipe` will be added. If there are existing duplicate values, this will fail.
  - The required column `id` was added to the `IngredientInRecipe` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `order` to the `IngredientInRecipe` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sectionId` to the `IngredientInRecipe` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "IngredientInRecipe" DROP CONSTRAINT "IngredientInRecipe_pkey",
DROP COLUMN "name",
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "order" INTEGER NOT NULL,
ADD COLUMN     "sectionId" TEXT NOT NULL,
ADD CONSTRAINT "IngredientInRecipe_pkey" PRIMARY KEY ("id");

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
