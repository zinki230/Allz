-- Extend operational ownership metadata on the existing warehouse, zone, and affiliate records.
ALTER TABLE "warehouses" ADD COLUMN "managerId" UUID;
ALTER TABLE "delivery_zones" ADD COLUMN "createdById" UUID;
ALTER TABLE "affiliate_profiles" ADD COLUMN "managedById" UUID;

CREATE INDEX "warehouses_managerId_idx" ON "warehouses"("managerId");

ALTER TABLE "warehouses"
  ADD CONSTRAINT "warehouses_managerId_fkey"
  FOREIGN KEY ("managerId") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "delivery_zones"
  ADD CONSTRAINT "delivery_zones_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "affiliate_profiles"
  ADD CONSTRAINT "affiliate_profiles_managedById_fkey"
  FOREIGN KEY ("managedById") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
