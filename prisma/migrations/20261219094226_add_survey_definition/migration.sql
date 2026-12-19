-- CreateEnum
CREATE TYPE "SurveyStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'UNPUBLISHED');

-- CreateEnum
CREATE TYPE "SurveyFieldType" AS ENUM ('SHORT_TEXT', 'LONG_TEXT', 'NUMBER', 'EMAIL', 'PHONE', 'URL', 'SINGLE_SELECT', 'RADIO', 'MULTI_SELECT', 'TIME', 'DAY_OF_WEEK', 'IMAGE_UPLOAD', 'SECTION_HEADING', 'TERMS_ACKNOWLEDGEMENT');

-- CreateTable
CREATE TABLE "Survey" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "introText" TEXT NOT NULL DEFAULT '',
    "deadlineText" TEXT,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "closingMessage" TEXT NOT NULL DEFAULT '',
    "termsText" TEXT NOT NULL DEFAULT '',
    "status" "SurveyStatus" NOT NULL DEFAULT 'DRAFT',
    "cardMapping" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Survey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveyField" (
    "id" SERIAL NOT NULL,
    "surveyId" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "type" "SurveyFieldType" NOT NULL,
    "label" TEXT NOT NULL,
    "helperText" TEXT,
    "placeholder" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL,
    "allowOther" BOOLEAN NOT NULL DEFAULT false,
    "allowNA" BOOLEAN NOT NULL DEFAULT false,
    "validation" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SurveyField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SurveyFieldOption" (
    "id" SERIAL NOT NULL,
    "fieldId" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "SurveyFieldOption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Survey_status_idx" ON "Survey"("status");

-- CreateIndex
CREATE INDEX "SurveyField_surveyId_sortOrder_idx" ON "SurveyField"("surveyId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SurveyField_surveyId_key_key" ON "SurveyField"("surveyId", "key");

-- CreateIndex
CREATE INDEX "SurveyFieldOption_fieldId_sortOrder_idx" ON "SurveyFieldOption"("fieldId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SurveyFieldOption_fieldId_value_key" ON "SurveyFieldOption"("fieldId", "value");

-- AddForeignKey
ALTER TABLE "SurveyField" ADD CONSTRAINT "SurveyField_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "Survey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SurveyFieldOption" ADD CONSTRAINT "SurveyFieldOption_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "SurveyField"("id") ON DELETE CASCADE ON UPDATE CASCADE;
