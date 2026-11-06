-- Комментарий к расчёту и предложения из нескольких позиций.
-- Все новые поля необязательные: существующие расчёты остаются без изменений.
-- kind: single — одиночный расчёт, proposal — предложение, item — позиция предложения.
-- Позиции хранятся строками той же таблицы без copied_text, поэтому прежний список
-- истории и резервные копии их не затрагивают и продолжают работать.
ALTER TABLE `{{prefix}}calculations`
  ADD COLUMN `kind` varchar(20) NOT NULL DEFAULT 'single' AFTER `module_id`,
  ADD COLUMN `title` varchar(255) NULL AFTER `product_id`,
  ADD COLUMN `comment` text NULL,
  ADD COLUMN `comment_search` text NULL,
  ADD COLUMN `comment_digits` text NULL,
  ADD COLUMN `proposal_id` bigint unsigned NULL,
  ADD COLUMN `position` int unsigned NULL,
  ADD COLUMN `based_on_id` bigint unsigned NULL,
  ADD COLUMN `version_no` int unsigned NOT NULL DEFAULT 1,
  ADD COLUMN `quantity` int unsigned NULL,
  ADD COLUMN `unit_price` decimal(14,2) NULL,
  ADD COLUMN `delivery_included` tinyint(1) NOT NULL DEFAULT 0,
  ADD COLUMN `request_key` char(36) NULL,
  ADD UNIQUE KEY `uniq_calc_request_key` (`request_key`),
  ADD KEY `idx_calc_proposal` (`proposal_id`,`position`),
  ADD KEY `idx_calc_kind` (`kind`);
