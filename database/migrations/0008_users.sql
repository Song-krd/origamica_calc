-- 2.30.0: персональные учётные записи вместо общего пароля доступа и пароля администратора.
CREATE TABLE IF NOT EXISTS `{{prefix}}users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `login` varchar(64) NOT NULL,
  `name` varchar(120) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('manager','admin') NOT NULL DEFAULT 'manager',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `last_login_at` datetime NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_login` (`login`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}user_remember_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `selector` char(24) NOT NULL,
  `validator_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  `last_used_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_remember_selector` (`selector`),
  KEY `idx_user_remember_user` (`user_id`),
  CONSTRAINT `fk_user_remember_user` FOREIGN KEY (`user_id`) REFERENCES `{{prefix}}users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `{{prefix}}calculations`
  ADD COLUMN `user_id` bigint unsigned NULL AFTER `mode`,
  ADD KEY `idx_calc_user` (`user_id`, `id`);

ALTER TABLE `{{prefix}}audit_log`
  ADD COLUMN `user_id` bigint unsigned NULL AFTER `actor`,
  ADD KEY `idx_audit_user` (`user_id`);

-- Текущий пароль администратора становится паролем пользователя «admin».
INSERT IGNORE INTO `{{prefix}}users` (`login`,`name`,`password_hash`,`role`,`is_active`,`created_at`,`updated_at`)
SELECT 'admin', 'Администратор', `value_text`, 'admin', 1, NOW(), NOW()
FROM `{{prefix}}system_settings` WHERE `key_name`='admin_password_hash' AND `value_text` <> '';

-- Старые входы по общему паролю и паролю администратора больше не действуют.
DELETE FROM `{{prefix}}site_access_tokens`;
DELETE FROM `{{prefix}}admin_remember_tokens`;
