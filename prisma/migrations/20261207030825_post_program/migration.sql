-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "programId" TEXT;

-- CreateIndex
CREATE INDEX "Post_programId_idx" ON "Post"("programId");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE SET NULL ON UPDATE CASCADE;
