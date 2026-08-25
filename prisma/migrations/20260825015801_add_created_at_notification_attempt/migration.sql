/*
  Warnings:

  - You are about to drop the column `responseBody` on the `notification_attempts` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `notification_attempts` table. All the data in the column will be lost.
  - You are about to drop the column `timestamp` on the `notification_attempts` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "notification_attempts" DROP COLUMN "responseBody",
DROP COLUMN "status",
DROP COLUMN "timestamp",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "httpStatus" INTEGER;
