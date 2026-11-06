-- Прайс лазерной гравировки (scope «laser») как отдельный документ конфигурации.
-- Раздел добавляется ко всем версиям прайса, где его ещё нет (новая установка уже
-- засевает его напрямую). Это данные, а не структура: схема БД не меняется.
-- Модуль работает и без этой записи — LaserConfig читает встроенный seed, — но запись
-- делает прайс редактируемым в конфигураторе и переносимым при импорте/экспорте.
SET @laser_json = '{"version":"1.0.0","TAX_RATE":0.07,"calculation":{"hourly_rate":1600,"base_fee":200,"min_order":400,"handling_minutes":4,"job_overhead_minutes":2,"machine_hour_cost":70,"waste_percent":15,"cut_speed_cm_min":300,"selling_round_step":50,"cost_round_step":1,"min_width_mm":1,"min_height_mm":1,"max_width_mm":2000,"max_height_mm":2000,"max_quantity":100000,"calibrated":false},"fill_levels":[{"id":"light","label":"Лёгкая (мелкий элемент/строка)","coverage":0.3},{"id":"medium","label":"Средняя (текст на часть поля)","coverage":0.6},{"id":"dense","label":"Плотная (почти всё поле)","coverage":0.9}],"regimes":[{"id":"standard","label":"Стандарт","rate_cm2_min":8},{"id":"fine","label":"Мелкий / точный","rate_cm2_min":3}],"materials":[{"id":"plastic_silver","label":"Двухслойный пластик (серебро)","group":"Пластик","sheet_width_mm":1200,"sheet_height_mm":600,"sheet_price":1850},{"id":"plastic_gold","label":"Двухслойный пластик (золото)","group":"Пластик","sheet_width_mm":1200,"sheet_height_mm":600,"sheet_price":1850}],"frame":{"label":"Рамка / контур по периметру"}}';

INSERT INTO `{{prefix}}config_documents` (`version_id`, `scope`, `data_json`, `checksum`, `updated_at`)
SELECT v.`id`, 'laser', @laser_json, SHA2(@laser_json, 256), NOW()
FROM `{{prefix}}config_versions` v
WHERE NOT EXISTS (
  SELECT 1 FROM `{{prefix}}config_documents` d
  WHERE d.`version_id` = v.`id` AND d.`scope` = 'laser'
);
