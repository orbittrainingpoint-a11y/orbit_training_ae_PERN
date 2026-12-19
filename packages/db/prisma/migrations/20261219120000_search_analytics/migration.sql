-- Search analytics (Google Search Console + Bing) and marketing agent reports

CREATE TABLE "search_daily" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "clicks" INTEGER NOT NULL,
    "impressions" INTEGER NOT NULL,
    "ctr" DOUBLE PRECISION NOT NULL,
    "position" DOUBLE PRECISION NOT NULL,
    CONSTRAINT "search_daily_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "search_daily_source_date_key" ON "search_daily"("source", "date");

CREATE TABLE "search_rows" (
    "id" BIGSERIAL NOT NULL,
    "source" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "query" TEXT NOT NULL,
    "page" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL,
    "impressions" INTEGER NOT NULL,
    "position" DOUBLE PRECISION NOT NULL,
    CONSTRAINT "search_rows_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "search_rows_source_date_idx" ON "search_rows"("source", "date");
CREATE INDEX "search_rows_source_query_idx" ON "search_rows"("source", "query");
CREATE INDEX "search_rows_source_page_idx" ON "search_rows"("source", "page");

CREATE TABLE "marketing_reports" (
    "id" TEXT NOT NULL,
    "agent" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "marketing_reports_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "marketing_reports_agent_createdAt_idx" ON "marketing_reports"("agent", "createdAt");
