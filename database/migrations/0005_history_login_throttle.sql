-- 2.6.0: история расчётов и ограничение попыток входа.
ALTER TABLE `{{prefix}}calculations`
  ADD COLUMN `summary` varchar(255) NULL AFTER `product_id`,
  ADD COLUMN `selling_price` decimal(14,2) NULL AFTER `summary`,
  ADD COLUMN `copied_text` longtext NULL AFTER `result_json`,
  ADD COLUMN `input_hash` char(64) NULL AFTER `copied_text`,
  ADD KEY `idx_calc_input_hash` (`input_hash`);

CREATE TABLE IF NOT EXISTS `{{prefix}}login_attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `scope` varchar(20) NOT NULL,
  `ip_hash` char(64) NOT NULL,
  `failures` int unsigned NOT NULL DEFAULT 0,
  `first_failed_at` datetime NOT NULL,
  `locked_until` datetime NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_login_scope_ip` (`scope`,`ip_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
