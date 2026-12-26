ALTER TABLE "users" ADD COLUMN "googleSubject" VARCHAR(255);
CREATE UNIQUE INDEX "users_googleSubject_key" ON "users"("googleSubject");
ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL;
