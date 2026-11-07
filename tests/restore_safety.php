<?php
declare(strict_types=1);

use CalcV2\Backup\BackupService;
use CalcV2\Bootstrap;
use CalcV2\Database;

// This scenario writes to and restores a disposable installation exclusively.
if (PHP_SAPI !== 'cli' || getenv('CALC_DISPOSABLE_TEST') !== '1') {
    exit("Requires a disposable installation and CALC_DISPOSABLE_TEST=1.\n");
}
require_once dirname(__DIR__) . '/app/Bootstrap.php';
Bootstrap::boot(true);
$service = new BackupService();
$db = Database::connection();
$table = Database::table('system_settings');
$db->exec("CREATE TABLE calc_unrelated_test (value INT) ENGINE=InnoDB");
$db->exec("INSERT INTO calc_unrelated_test VALUES (19)");
$backup = $service->create();
$path = $service->pathById($backup['id']);
$zip = new ZipArchive();
$zip->open($path);
$payload = json_decode($zip->getFromName('database.json'), true, 512, JSON_THROW_ON_ERROR);
$zip->close();
$db->exec("UPDATE `{$table}` SET value_text='marker' WHERE key_name='branding_title'");
$marker = static fn() => $db->query("SELECT value_text FROM `{$table}` WHERE key_name='branding_title'")->fetchColumn();
foreach (['empty', 'missing', 'duplicate-row'] as $case) {
    $invalid = $payload;
    if ($case === 'empty') $invalid['tables'] = [];
    // Обязательная таблица (users и user_remember_tokens необязательны: их нет в копиях до 2.30.0).
    if ($case === 'missing') $invalid['tables'] = array_values(array_filter($invalid['tables'], static fn($t) => $t['name'] !== Database::table('calculations')));
    if ($case === 'duplicate-row') $invalid['tables'][0]['rows'][] = $invalid['tables'][0]['rows'][0];
    $badPath = tempnam(sys_get_temp_dir(), 'calc-test');
    $zip->open($badPath, ZipArchive::OVERWRITE);
    $zip->addFromString('database.json', json_encode($invalid, JSON_THROW_ON_ERROR));
    $zip->close();
    $rejected = false;
    try {
        $service->restoreFromPath($badPath);
    } catch (Throwable $error) {
        $rejected = true;
    } finally {
        unlink($badPath);
    }
    if (!$rejected || $marker() !== 'marker') throw new RuntimeException("Restore safety failed: {$case}");
}
$service->restoreFromPath($path);
if ($marker() === 'marker' || (int)$db->query('SELECT value FROM calc_unrelated_test')->fetchColumn() !== 19) {
    throw new RuntimeException('Valid restore failed or touched unrelated data.');
}
// Копия до 2.30.0 без таблиц пользователей: восстанавливается, текущие пользователи остаются.
$users = Database::table('users');
$usersBefore = (int)$db->query("SELECT COUNT(*) FROM `{$users}`")->fetchColumn();
$legacy = $payload;
$legacy['tables'] = array_values(array_filter($legacy['tables'], static fn($t) => !in_array($t['name'], [$users, Database::table('user_remember_tokens')], true)));
$legacyPath = tempnam(sys_get_temp_dir(), 'calc-test');
$zip->open($legacyPath, ZipArchive::OVERWRITE);
$zip->addFromString('database.json', json_encode($legacy, JSON_THROW_ON_ERROR));
$zip->close();
try {
    $service->restoreFromPath($legacyPath);
} finally {
    unlink($legacyPath);
}
if ($usersBefore < 1 || (int)$db->query("SELECT COUNT(*) FROM `{$users}`")->fetchColumn() !== $usersBefore) {
    throw new RuntimeException('Legacy restore lost users.');
}
echo "Restore safety OK\n";
