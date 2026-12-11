-- AlterTable
ALTER TABLE "trainers" ADD COLUMN     "badge" TEXT,
ADD COLUMN     "stats" JSONB,
ADD COLUMN     "careerJourney" JSONB,
ADD COLUMN     "skillGroups" JSONB,
ADD COLUMN     "publications" JSONB,
ADD COLUMN     "certificationCards" JSONB;
