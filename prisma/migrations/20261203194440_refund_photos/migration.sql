-- AlterTable
ALTER TABLE "refunds" ADD COLUMN     "photoPaths" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "photosPurgedAt" TIMESTAMP(3);
