CREATE TABLE "PublicPortfolio" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PublicPortfolio_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PublicPortfolio_userId_key" ON "PublicPortfolio"("userId");
CREATE UNIQUE INDEX "PublicPortfolio_slug_key" ON "PublicPortfolio"("slug");
CREATE INDEX "PublicPortfolio_published_updatedAt_idx" ON "PublicPortfolio"("published", "updatedAt");
ALTER TABLE "PublicPortfolio" ADD CONSTRAINT "PublicPortfolio_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
