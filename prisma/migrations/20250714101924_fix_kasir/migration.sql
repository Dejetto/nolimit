/*
  Warnings:

  - You are about to drop the `password_kasir` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE `password_kasir`;

-- CreateTable
CREATE TABLE `kasir` (
    `id_kasir` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `kasir_email_key`(`email`),
    PRIMARY KEY (`id_kasir`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
