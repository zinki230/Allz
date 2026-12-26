CREATE TYPE "ProductTier" AS ENUM ('ENTRY', 'MID', 'HIGH', 'PREMIUM');
ALTER TABLE "products" ADD COLUMN "tier" "ProductTier" NOT NULL DEFAULT 'MID';
