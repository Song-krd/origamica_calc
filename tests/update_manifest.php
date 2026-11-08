<?php
declare(strict_types=1);

// manifest.delete: which paths an update package is allowed to remove.

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::autoload();

use CalcV2\Update\UpdateService;

$service = new UpdateService();
$deletions = new ReflectionMethod(UpdateService::class, 'deletions');
$validate = new ReflectionMethod(UpdateService::class, 'validateManifest');

$stage = sys_get_temp_dir() . '/calc-update-test-' . bin2hex(random_bytes(4));
mkdir($stage . '/files/assets', 0775, true);
file_put_contents($stage . '/files/assets/app.js', '//');

function expectSame(mixed $actual, mixed $expected, string $label): void
{
    if ($actual !== $expected) {
        throw new RuntimeException($label . ': ожидалось ' . json_encode($expected, JSON_UNESCAPED_UNICODE) . ', получено ' . json_encode($actual, JSON_UNESCAPED_UNICODE));
    }
}

function expectFailure(callable $fn, string $label): void
{
    try {
        $fn();
    } catch (Throwable) {
        return;
    }
    throw new RuntimeException($label . ': ожидалась ошибка');
}

expectSame(
    $deletions->invoke($service, ['delete' => ['assets/configuration.css', '/assets/old.js', 'assets/configuration.css']], $stage . '/files'),
    ['assets/configuration.css', 'assets/old.js'],
    'обычные пути, дубли и ведущий слеш'
);
expectSame(
    $deletions->invoke($service, ['delete' => ['assets/app.js']], $stage . '/files'),
    [],
    'файл, который пакет сам поставляет, не удаляется'
);
expectSame($deletions->invoke($service, [], $stage . '/files'), [], 'manifest без delete');

foreach (['../index.php', 'assets/../../etc/passwd', 'storage/backups/a.zip', 'app/config/local.php', 'storage/installed.lock', 'assets/'] as $bad) {
    expectFailure(fn() => $deletions->invoke($service, ['delete' => [$bad]], $stage . '/files'), "запрещённый путь {$bad}");
}
expectFailure(fn() => $validate->invoke($service, ['version' => '1.0.0', 'delete' => 'assets/x.css']), 'delete не список');
expectFailure(fn() => $validate->invoke($service, ['version' => '1.0.0', 'delete' => [1]]), 'delete с не-строкой');
$validate->invoke($service, ['version' => '1.0.0', 'delete' => ['assets/x.css']]);

unlink($stage . '/files/assets/app.js');
rmdir($stage . '/files/assets');
rmdir($stage . '/files');
rmdir($stage);
echo "update manifest: ok\n";
