<?php
declare(strict_types=1);

// Проверка живости для внешнего мониторинга (UptimeRobot и т. п.). Без пароля доступа,
// без сессии и без подробностей: только общий статус и три флага.
// 200 — база и storage в порядке, 503 — нет. Состояние бэкапа на код ответа не влияет.
use CalcV2\Bootstrap;
use CalcV2\Database;

require_once __DIR__ . '/app/Bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$checks = ['db' => false, 'storage' => false, 'backup' => 'none'];
try {
    Bootstrap::boot(false, false);
    $pdo = Database::connection();
    $checks['db'] = (bool)$pdo->query('SELECT 1')->fetchColumn();
    $checks['storage'] = is_writable(Bootstrap::root() . '/storage/tmp');
    $last = $pdo->query('SELECT MAX(`created_at`) FROM `' . Database::table('backups') . '`')->fetchColumn();
    if ($last) {
        $checks['backup'] = strtotime((string)$last) >= time() - 2 * 86400 ? 'ok' : 'stale';
    }
} catch (Throwable $e) {
    error_log('[Calculator V2] health: ' . $e->getMessage());
}
$ok = $checks['db'] && $checks['storage'];
http_response_code($ok ? 200 : 503);
echo json_encode(['ok' => $ok] + $checks, JSON_THROW_ON_ERROR);
