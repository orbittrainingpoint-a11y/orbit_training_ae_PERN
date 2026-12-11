-- AlterTable
ALTER TABLE "trainers" ADD COLUMN     "slug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "trainers_slug_key" ON "trainers"("slug");
