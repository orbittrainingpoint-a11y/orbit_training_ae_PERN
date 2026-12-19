-- CreateTable
CREATE TABLE "page_proposals" (
    "id" TEXT NOT NULL,
    "agent" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "targetSlug" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "reason" TEXT,
    "evidence" JSONB,
    "current" JSONB,
    "proposed" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "decidedAt" TIMESTAMP(3),
    "decidedBy" TEXT,
    "note" TEXT,
    "applied" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "page_proposals_status_createdAt_idx" ON "page_proposals"("status", "createdAt");

-- CreateIndex
CREATE INDEX "page_proposals_targetType_targetId_idx" ON "page_proposals"("targetType", "targetId");
