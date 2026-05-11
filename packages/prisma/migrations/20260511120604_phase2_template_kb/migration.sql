-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'ACTIVE', 'DEPRECATED');

-- CreateEnum
CREATE TYPE "KnowledgeEntryType" AS ENUM ('DOCUMENT_CHUNK', 'ENTITY', 'CORRECTION');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'PARSING', 'EXTRACTING', 'REVIEWING', 'COMPLETED', 'FAILED');

-- AlterTable
ALTER TABLE "ExtractionResult" ADD COLUMN     "templateId" TEXT;

-- CreateTable
CREATE TABLE "UnitTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "industry" TEXT NOT NULL DEFAULT 'petrochemical',
    "unitType" TEXT NOT NULL,
    "description" TEXT,
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "equipmentSchemas" JSONB NOT NULL,
    "namingConventions" JSONB NOT NULL,
    "hierarchyRules" JSONB NOT NULL,
    "fewShotExamples" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnitTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeEntry" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "entryType" "KnowledgeEntryType" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "extractionId" TEXT,
    "entityId" TEXT,
    "correctionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtractionJob" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "modelId" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "templateId" TEXT,
    "usedRag" BOOLEAN NOT NULL DEFAULT false,
    "ragContextIds" TEXT[],
    "rawOutput" JSONB,
    "parsedEntities" JSONB,
    "confidence" DOUBLE PRECISION,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExtractionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateMatch" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "matchedTemplateId" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "reasoning" TEXT,
    "manualOverride" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TemplateMatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UnitTemplate_code_key" ON "UnitTemplate"("code");

-- CreateIndex
CREATE INDEX "UnitTemplate_unitType_idx" ON "UnitTemplate"("unitType");

-- CreateIndex
CREATE INDEX "UnitTemplate_status_idx" ON "UnitTemplate"("status");

-- Add vector embedding column to KnowledgeEntry
ALTER TABLE "KnowledgeEntry" ADD COLUMN "embedding" vector(1536);

-- Create HNSW index for fast similarity search
CREATE INDEX "KnowledgeEntry_embedding_idx" ON "KnowledgeEntry" USING hnsw ("embedding" vector_cosine_ops);

-- CreateIndex
CREATE INDEX "KnowledgeEntry_documentId_idx" ON "KnowledgeEntry"("documentId");

-- CreateIndex
CREATE INDEX "KnowledgeEntry_entryType_idx" ON "KnowledgeEntry"("entryType");

-- CreateIndex
CREATE INDEX "ExtractionJob_documentId_idx" ON "ExtractionJob"("documentId");

-- CreateIndex
CREATE INDEX "ExtractionJob_status_idx" ON "ExtractionJob"("status");

-- CreateIndex
CREATE INDEX "TemplateMatch_documentId_idx" ON "TemplateMatch"("documentId");

-- AddForeignKey
ALTER TABLE "KnowledgeEntry" ADD CONSTRAINT "KnowledgeEntry_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractionJob" ADD CONSTRAINT "ExtractionJob_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
