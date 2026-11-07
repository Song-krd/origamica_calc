<?php
declare(strict_types=1);

// Для cron на хостинге: создаёт полную копию и выгружает её на WebDAV (если настроен offsite).
// Пример: 15 3 * * * php /путь/к/сайту/tools/offsite-backup.php
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false);
$result = (new \CalcV2\Backup\BackupService())->create('cron');
$offsite = $result['offsite'] ?? null;
echo $result['file_name'], ' — ', $offsite === null ? 'выгрузка не настроена' : $offsite['message'], "\n";
exit($offsite !== null && !$offsite['ok'] ? 1 : 0);
