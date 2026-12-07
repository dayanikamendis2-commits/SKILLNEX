ALTER TABLE "Job"
  ADD COLUMN "category" TEXT,
  ADD COLUMN "experienceLevel" TEXT,
  ADD COLUMN "educationLevel" TEXT,
  ADD COLUMN "vacancyCount" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "internshipDuration" TEXT,
  ADD COLUMN "allowance" INTEGER;
