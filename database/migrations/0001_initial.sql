CREATE TABLE IF NOT EXISTS `{{prefix}}system_settings` (
  `key_name` varchar(100) NOT NULL,
  `value_text` longtext NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}config_versions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `version_no` int unsigned NOT NULL,
  `status` enum('draft','published','archived') NOT NULL DEFAULT 'draft',
  `parent_version_id` bigint unsigned NULL,
  `note` varchar(500) NULL,
  `created_at` datetime NOT NULL,
  `published_at` datetime NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_version_no` (`version_no`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}config_documents` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `version_id` bigint unsigned NOT NULL,
  `scope` varchar(80) NOT NULL,
  `data_json` longtext NOT NULL,
  `checksum` char(64) NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_version_scope` (`version_id`,`scope`),
  CONSTRAINT `fk_config_documents_version` FOREIGN KEY (`version_id`) REFERENCES `{{prefix}}config_versions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}app_migrations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(190) NOT NULL,
  `applied_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_migration` (`migration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}app_releases` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `version` varchar(80) NOT NULL,
  `schema_version` int unsigned NOT NULL,
  `status` enum('active','archived','failed') NOT NULL,
  `notes` text NULL,
  `installed_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_release_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}audit_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor` enum('manager','admin','system') NOT NULL DEFAULT 'system',
  `user_id` bigint unsigned NULL,
  `action` varchar(120) NOT NULL,
  `details_json` longtext NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`),
  KEY `idx_audit_action` (`action`),
  KEY `idx_audit_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}backups` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `file_name` varchar(255) NOT NULL,
  `backup_type` varchar(50) NOT NULL,
  `size_bytes` bigint unsigned NOT NULL DEFAULT 0,
  `sha256` char(64) NOT NULL,
  `app_version` varchar(80) NOT NULL,
  `config_version` int unsigned NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_backup_file` (`file_name`),
  KEY `idx_backup_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `{{prefix}}calculations` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `module_id` varchar(80) NOT NULL,
  `kind` varchar(20) NOT NULL DEFAULT 'single',
  `product_id` varchar(120) NULL,
  `title` varchar(255) NULL,
  `summary` varchar(255) NULL,
  `selling_price` decimal(14,2) NULL,
  `mode` enum('manager','admin') NOT NULL DEFAULT 'manager',
  `user_id` bigint unsigned NULL,
  `input_json` longtext NOT NULL,
  `result_json` longtext NOT NULL,
  `copied_text` longtext NULL,
  `input_hash` char(64) NULL,
  `config_version` int unsigned NOT NULL,
  `app_version` varchar(80) NOT NULL,
  `created_at` datetime NOT NULL,
  `comment` text NULL,
  `comment_search` text NULL,
  `comment_digits` text NULL,
  `proposal_id` bigint unsigned NULL,
  `position` int unsigned NULL,
  `based_on_id` bigint unsigned NULL,
  `version_no` int unsigned NOT NULL DEFAULT 1,
  `quantity` int unsigned NULL,
  `unit_price` decimal(14,2) NULL,
  `delivery_included` tinyint(1) NOT NULL DEFAULT 0,
  `request_key` char(36) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_calc_request_key` (`request_key`),
  KEY `idx_calc_module` (`module_id`),
  KEY `idx_calc_created` (`created_at`),
  KEY `idx_calc_input_hash` (`input_hash`),
  KEY `idx_calc_proposal` (`proposal_id`,`position`),
  KEY `idx_calc_kind` (`kind`),
  KEY `idx_calc_user` (`user_id`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS `{{prefix}}admin_remember_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `selector` char(24) COLLATE utf8mb4_unicode_ci NOT NULL,
  `validator_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  `last_used_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admin_remember_selector` (`selector`),
  KEY `idx_admin_remember_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
