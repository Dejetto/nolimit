/*
  Remove Discount System Migration
  
  This migration removes all discount-related tables and fields from the database.
*/

-- Drop foreign key from pembayaran table
SET @db_name = DATABASE();
SET @fk_name = (SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = @db_name AND TABLE_NAME = 'pembayaran' AND COLUMN_NAME = 'id_diskon' AND REFERENCED_TABLE_NAME IS NOT NULL LIMIT 1);
SET @sql_stmt = IF(@fk_name IS NOT NULL, CONCAT('ALTER TABLE `pembayaran` DROP FOREIGN KEY ', @fk_name), 'SELECT "No FK to drop"');
PREPARE stmt FROM @sql_stmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Drop id_diskon column from pembayaran table
ALTER TABLE `pembayaran` DROP COLUMN `id_diskon`;

-- Drop diskon table (this will automatically drop its foreign keys)
DROP TABLE IF EXISTS `diskon`;

-- Drop ketentuan_diskon table
DROP TABLE IF EXISTS `ketentuan_diskon`;

