CREATE TABLE IF NOT EXISTS `{{prefix}}site_access_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `selector` char(24) NOT NULL,
  `validator_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  `last_used_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_site_access_selector` (`selector`),
  KEY `idx_site_access_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `{{prefix}}system_settings` (`key_name`,`value_text`,`updated_at`) VALUES
('site_access_enabled','0',NOW()),
('site_access_password_hash','',NOW()),
('branding_title','Калькулятор V2',NOW()),
('branding_subtitle','отдельный проект',NOW()),
('branding_theme','light',NOW()),
('branding_accent','blue',NOW()),
('branding_favicon_data','',NOW())
ON DUPLICATE KEY UPDATE `key_name`=VALUES(`key_name`);
