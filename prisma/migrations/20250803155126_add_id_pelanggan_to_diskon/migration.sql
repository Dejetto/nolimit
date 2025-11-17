/*
  Warnings:

  - You are about to drop the column `aktif` on the `diskon` table. All the data in the column will be lost.
  - You are about to drop the column `berakhir` on the `diskon` table. All the data in the column will be lost.
  - You are about to drop the column `mulai` on the `diskon` table. All the data in the column will be lost.
  - You are about to drop the column `nama` on the `diskon` table. All the data in the column will be lost.
  - Added the required column `updated_at` to the `diskon` table without a default value. This is not possible if the table is not empty.

*/
-- Clean up existing problematic data
DELETE FROM `diskon` WHERE `mulai` = '0000-00-00 00:00:00' OR `mulai` IS NULL;

-- DropForeignKey
ALTER TABLE `diskon` DROP FOREIGN KEY `diskon_id_pelanggan_fkey`;

-- DropIndex
DROP INDEX `diskon_id_pelanggan_fkey` ON `diskon`;

-- AlterTable
ALTER TABLE `diskon` DROP COLUMN `aktif`,
    DROP COLUMN `berakhir`,
    DROP COLUMN `mulai`,
    DROP COLUMN `nama`,
    ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'aktif',
    ADD COLUMN `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    MODIFY `id_pelanggan` INTEGER NULL;

-- CreateTable
CREATE TABLE `ketentuan_diskon` (
    `id_ketentuan` INTEGER NOT NULL AUTO_INCREMENT,
    `nama_ketentuan` VARCHAR(191) NOT NULL,
    `min_pembelian` INTEGER NOT NULL,
    `persen_diskon` INTEGER NOT NULL,
    `periode_hari` INTEGER NOT NULL DEFAULT 30,
    `status` VARCHAR(191) NOT NULL DEFAULT 'aktif',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id_ketentuan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `diskon` ADD CONSTRAINT `diskon_id_pelanggan_fkey` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan`(`id_pelanggan`) ON DELETE SET NULL ON UPDATE CASCADE;
