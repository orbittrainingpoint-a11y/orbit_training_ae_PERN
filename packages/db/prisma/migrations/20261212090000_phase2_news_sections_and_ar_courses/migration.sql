-- Phase 2: WordPress news sections on blog posts + Arabic course translations

ALTER TABLE "blog_posts" ADD COLUMN "section" TEXT;
CREATE INDEX "blog_posts_section_idx" ON "blog_posts"("section");

CREATE TABLE "course_translations" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "heroDescription" TEXT,
    "mobileDescription" TEXT,
    "webDescription" TEXT,
    "fullDescription1" TEXT,
    "fullDescription2" TEXT,
    "hours" TEXT,
    "modules" TEXT,
    "certificateType" TEXT,
    "instructorName" TEXT,
    "instructorCredentials" TEXT,
    "curriculum" JSONB NOT NULL DEFAULT '[]',
    "faqs" JSONB NOT NULL DEFAULT '[]',
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "metaKeywords" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "course_translations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "course_translations_locale_idx" ON "course_translations"("locale");
CREATE UNIQUE INDEX "course_translations_courseId_locale_key" ON "course_translations"("courseId", "locale");

ALTER TABLE "course_translations" ADD CONSTRAINT "course_translations_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
