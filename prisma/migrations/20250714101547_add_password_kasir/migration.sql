-- CreateTable
CREATE TABLE `password_kasir` (
    `id_kasir` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `password_kasir_email_key`(`email`),
    PRIMARY KEY (`id_kasir`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
