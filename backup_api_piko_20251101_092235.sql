-- MySQL dump 10.13  Distrib 8.0.42, for Linux (x86_64)
--
-- Host: localhost    Database: api_piko
-- ------------------------------------------------------
-- Server version	8.0.42-0ubuntu0.22.04.1

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('13baa07b-1341-40bf-89ef-4a9c9d8f0892','ae2e2ec431502fefd985cbd4b37755aed1e7cb681b11e255f8a10f936d140d7e','2025-10-29 10:34:09.790','20250517080223_ubah_ststus_transaksi',NULL,NULL,'2025-10-29 10:34:09.673',1),('224ae66a-fa80-4a2d-a413-e1cfc120e94f','2b6f66a69872c29780064c27f752e6666d92726c67d98301ec2eee5021f1e071','2025-10-29 10:34:09.871','20250714101924_fix_kasir',NULL,NULL,'2025-10-29 10:34:09.832',1),('47de384a-c997-452b-9dbe-4548b2b3cc04','08dcb79015d1cd8ba79f5c60c0a54c1ff3ce83a9aee5aea0361b8e9ffb803af5','2025-10-29 10:34:50.212','20251029000000_remove_discount_system','',NULL,'2025-10-29 10:34:50.212',0),('5f8f5353-5f14-4f9c-8f60-6a1a5187e3d6','da7ec78b9950f9a24ef77574f7f7e7ce6cb0444ca6d2709fc03148d0ff417945',NULL,'20250803155126_add_id_pelanggan_to_diskon','A migration failed to apply. New migrations cannot be applied before the error is recovered from. Read more about how to resolve migration issues in a production database: https://pris.ly/d/migrate-resolve\n\nMigration name: 20250803155126_add_id_pelanggan_to_diskon\n\nDatabase error code: 1292\n\nDatabase error:\nIncorrect datetime value: \'0000-00-00 00:00:00\' for column \'mulai\' at row 1\n\nPlease check the query number 1 from the migration file.\n\n   0: sql_schema_connector::apply_migration::apply_script\n           with migration_name=\"20250803155126_add_id_pelanggan_to_diskon\"\n             at schema-engine/connectors/sql-schema-connector/src/apply_migration.rs:106\n   1: schema_core::commands::apply_migrations::Applying migration\n           with migration_name=\"20250803155126_add_id_pelanggan_to_diskon\"\n             at schema-engine/core/src/commands/apply_migrations.rs:91\n   2: schema_core::state::ApplyMigrations\n             at schema-engine/core/src/state.rs:226',NULL,'2025-10-29 10:34:09.913',0),('705178b4-b270-4321-b261-14001a327f7c','2298a89eefb17e084b39731cea8c07f5718f9b4d829eeb5dac4762daf2dde1f8','2025-10-29 10:34:09.118','20250505043923_init',NULL,NULL,'2025-10-29 10:34:09.009',1),('ca45ea2f-6ee5-40ec-9998-539e41c2d3df','cc1b6601cc675eb9ed6aa2a0a77094d050179b42640c804c779990c8ad312836','2025-10-29 10:34:09.183','20250505051406_add_unique_to_email',NULL,NULL,'2025-10-29 10:34:09.120',1),('ce7db916-6e54-4bfd-a5a9-768b8375f673','baa586c2486bbcd592cae4d56e8fef964f2b564ee617a5daa51a03566e80d2eb','2025-10-29 10:34:09.830','20250714101547_add_password_kasir',NULL,NULL,'2025-10-29 10:34:09.792',1),('e21d4060-e0f0-4354-84c3-0b1c44f25214','7d13f9bdbb978590390ac5d165dbedd206f5a2a4a5a74e5dfc6f2cf9fe3b6fbd','2025-10-29 10:34:09.671','20250517034856_add_diskon_model',NULL,NULL,'2025-10-29 10:34:09.185',1),('f3e7a4d3-a016-4782-8f8e-31fadf8d1973','da516bf130e42f2092f9d79fdc8237036df87d80b93209dd44f28c9f2759bd22','2025-10-29 10:34:09.911','20250803124147_add_admin_management_tables',NULL,NULL,'2025-10-29 10:34:09.873',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin`
--

DROP TABLE IF EXISTS `admin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin` (
  `id_admin` int NOT NULL AUTO_INCREMENT,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_admin`),
  UNIQUE KEY `admin_email_key` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin`
--

LOCK TABLES `admin` WRITE;
/*!40000 ALTER TABLE `admin` DISABLE KEYS */;
INSERT INTO `admin` VALUES (3,'admin@gmail.com','$2b$10$XORhJJXN4J0poTd2aASNae7Kc1zyu43xqlzZWugwqesLJJUwY25vq','Administrator');
/*!40000 ALTER TABLE `admin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `antrian_cuci`
--

DROP TABLE IF EXISTS `antrian_cuci`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `antrian_cuci` (
  `id_antrian` int NOT NULL AUTO_INCREMENT,
  `no_antrian` int NOT NULL,
  `id_pembayaran` int NOT NULL,
  `plat_nomor` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `merek_mobil` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tgl_waktu` datetime(3) NOT NULL,
  PRIMARY KEY (`id_antrian`),
  KEY `antrian_cuci_id_pembayaran_fkey` (`id_pembayaran`),
  CONSTRAINT `antrian_cuci_id_pembayaran_fkey` FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `antrian_cuci`
--

LOCK TABLES `antrian_cuci` WRITE;
/*!40000 ALTER TABLE `antrian_cuci` DISABLE KEYS */;
INSERT INTO `antrian_cuci` VALUES (1,1,8,'b21321bg','toyota','diambil','2025-10-30 08:30:46.675'),(2,2,9,'b21321bg','toyota','diproses','2025-10-30 08:31:13.409'),(3,1,16,'BE 2391 TG','Beat','diambil','2025-10-31 00:57:16.484');
/*!40000 ALTER TABLE `antrian_cuci` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `harga_cuci`
--

DROP TABLE IF EXISTS `harga_cuci`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `harga_cuci` (
  `id_harga` int NOT NULL AUTO_INCREMENT,
  `nama_layanan` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `harga` int NOT NULL,
  PRIMARY KEY (`id_harga`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `harga_cuci`
--

LOCK TABLES `harga_cuci` WRITE;
/*!40000 ALTER TABLE `harga_cuci` DISABLE KEYS */;
INSERT INTO `harga_cuci` VALUES (1,'Cuci Motor Kecil',15000),(2,'Cuci Motor Besar',20000);
/*!40000 ALTER TABLE `harga_cuci` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `kasir`
--

DROP TABLE IF EXISTS `kasir`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `kasir` (
  `id_kasir` int NOT NULL AUTO_INCREMENT,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_kasir`),
  UNIQUE KEY `kasir_email_key` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `kasir`
--

LOCK TABLES `kasir` WRITE;
/*!40000 ALTER TABLE `kasir` DISABLE KEYS */;
INSERT INTO `kasir` VALUES (2,'kasir@gmail.com','$2b$10$XORhJJXN4J0poTd2aASNae7Kc1zyu43xqlzZWugwqesLJJUwY25vq','Kasir'),(3,'dejet@gmail.com','$2b$10$5g2MhFeWYZocoetrAYCtGeRtiIPn7xX4xu9ISwJedIZh6KGcyf0Ea','dejet');
/*!40000 ALTER TABLE `kasir` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menu_kafe`
--

DROP TABLE IF EXISTS `menu_kafe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `menu_kafe` (
  `id_menu` int NOT NULL AUTO_INCREMENT,
  `nama_menu` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `harga_menu` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_menu` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_menu`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menu_kafe`
--

LOCK TABLES `menu_kafe` WRITE;
/*!40000 ALTER TABLE `menu_kafe` DISABLE KEYS */;
INSERT INTO `menu_kafe` VALUES (3,'Kopi','10000','kopi.jpg');
/*!40000 ALTER TABLE `menu_kafe` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pelanggan`
--

DROP TABLE IF EXISTS `pelanggan`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pelanggan` (
  `id_pelanggan` int NOT NULL AUTO_INCREMENT,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nama` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_pelanggan`),
  UNIQUE KEY `pelanggan_email_key` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pelanggan`
--

LOCK TABLES `pelanggan` WRITE;
/*!40000 ALTER TABLE `pelanggan` DISABLE KEYS */;
INSERT INTO `pelanggan` VALUES (3,'pelanggan@gmail.com','$2b$10$XORhJJXN4J0poTd2aASNae7Kc1zyu43xqlzZWugwqesLJJUwY25vq','Pelanggan'),(4,'fajar@gmail.com','$2b$10$5ktZ0doVE1NP0xkFM9DIqOWp.EuUgoLhP3mVJI/5MxjJx3TxwGxlC','fajar'),(5,'dejet@gmail.com','$2b$10$rOe.TgwfvA7GgLlbd1UeDerLKcBPee4Xp/OWBTOKSXR7AzMnVo43C','dejet'),(6,'guest_1761872236456@temp.com','guest_password','Rian');
/*!40000 ALTER TABLE `pelanggan` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pembayaran`
--

DROP TABLE IF EXISTS `pembayaran`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pembayaran` (
  `id_pembayaran` int NOT NULL AUTO_INCREMENT,
  `id_pelanggan` int NOT NULL,
  `metode_pembayaran` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gross_amount` int NOT NULL,
  `payment_type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `transaction_status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `transaction_time` datetime(3) NOT NULL,
  PRIMARY KEY (`id_pembayaran`),
  KEY `pembayaran_id_pelanggan_fkey` (`id_pelanggan`),
  CONSTRAINT `pembayaran_id_pelanggan_fkey` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pembayaran`
--

LOCK TABLES `pembayaran` WRITE;
/*!40000 ALTER TABLE `pembayaran` DISABLE KEYS */;
INSERT INTO `pembayaran` VALUES (1,4,'cash',0,'manual','pending','2025-10-30 08:27:32.513'),(2,4,'cash',0,'manual','pending','2025-10-30 08:27:35.323'),(3,4,'cash',0,'manual','pending','2025-10-30 08:27:40.825'),(4,4,'cash',0,'manual','pending','2025-10-30 08:27:43.002'),(5,4,'cash',0,'manual','pending','2025-10-30 08:27:50.530'),(6,4,'cash',0,'manual','pending','2025-10-30 08:29:56.068'),(7,4,'cash',0,'manual','pending','2025-10-30 08:30:12.631'),(8,4,'cash',15000,'manual','pending','2025-10-30 08:30:46.665'),(9,4,'cash',40000,'manual','pending','2025-10-30 08:31:13.395'),(10,3,'cash',0,'manual','pending','2025-10-30 08:31:31.172'),(11,3,'cash',0,'manual','pending','2025-10-30 08:33:43.619'),(12,3,'cash',10000,'manual','pending','2025-10-30 08:36:37.882'),(13,3,'transfer',10000,'midtrans','pending','2025-10-30 08:38:38.103'),(14,4,'cash',20000,'manual','pending','2025-10-30 08:39:52.657'),(15,4,'transfer',30000,'midtrans','pending','2025-10-30 08:40:04.592'),(16,6,'cash',15000,'cash_immediate','settlement','2025-10-31 00:57:16.475');
/*!40000 ALTER TABLE `pembayaran` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pesan_layar`
--

DROP TABLE IF EXISTS `pesan_layar`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pesan_layar` (
  `id_pesan` int NOT NULL AUTO_INCREMENT,
  `pesan` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_pesan`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pesan_layar`
--

LOCK TABLES `pesan_layar` WRITE;
/*!40000 ALTER TABLE `pesan_layar` DISABLE KEYS */;
INSERT INTO `pesan_layar` VALUES (1,'Selamat Datang Di Nolimit motowash & Caffe');
/*!40000 ALTER TABLE `pesan_layar` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pesanan_kafe`
--

DROP TABLE IF EXISTS `pesanan_kafe`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pesanan_kafe` (
  `id_pesanan` int NOT NULL AUTO_INCREMENT,
  `id_menu` int NOT NULL,
  `id_pembayaran` int NOT NULL,
  `jumlah` int NOT NULL,
  PRIMARY KEY (`id_pesanan`),
  KEY `pesanan_kafe_id_menu_fkey` (`id_menu`),
  KEY `pesanan_kafe_id_pembayaran_fkey` (`id_pembayaran`),
  CONSTRAINT `pesanan_kafe_id_menu_fkey` FOREIGN KEY (`id_menu`) REFERENCES `menu_kafe` (`id_menu`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `pesanan_kafe_id_pembayaran_fkey` FOREIGN KEY (`id_pembayaran`) REFERENCES `pembayaran` (`id_pembayaran`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pesanan_kafe`
--

LOCK TABLES `pesanan_kafe` WRITE;
/*!40000 ALTER TABLE `pesanan_kafe` DISABLE KEYS */;
INSERT INTO `pesanan_kafe` VALUES (15,3,9,2),(20,3,12,1),(21,3,13,1),(22,3,14,2),(23,3,15,3);
/*!40000 ALTER TABLE `pesanan_kafe` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-01  9:22:35
