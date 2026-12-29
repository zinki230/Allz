ALTER TABLE "product_images"
  ADD COLUMN "colorName" VARCHAR(80),
  ADD COLUMN "colorHex" VARCHAR(7);

CREATE INDEX "product_images_productId_colorName_sortOrder_idx"
  ON "product_images"("productId", "colorName", "sortOrder");
