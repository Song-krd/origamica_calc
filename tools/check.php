<?php
declare(strict_types=1);

// Быстрая проверка без БД: все seed-прайсы (обязательные и необязательные разделы) — корректный
// JSON-объект, version.json содержит версию приложения и схемы.
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::autoload();

use CalcV2\Configuration\ConfigTransfer;

$root = dirname(__DIR__);
$errors = [];

foreach (array_merge(ConfigTransfer::SCOPES, ConfigTransfer::OPTIONAL_SCOPES) as $scope) {
    $path = $root . '/database/seeds/' . $scope . '.json';
    if (!is_file($path)) {
        $errors[] = "Нет seed: {$scope}";
        continue;
    }
    try {
        $data = json_decode((string)file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($data) || $data === []) {
            $errors[] = "Seed {$scope} должен быть непустым объектом.";
        }
    } catch (Throwable $e) {
        $errors[] = "Некорректный JSON {$scope}: {$e->getMessage()}";
    }
}

try {
    $version = json_decode((string)file_get_contents($root . '/version.json'), true, 512, JSON_THROW_ON_ERROR);
    if (!isset($version['version'], $version['schema_version'])) {
        $errors[] = 'version.json не содержит обязательные поля.';
    }
} catch (Throwable $e) {
    $errors[] = 'Некорректный version.json: ' . $e->getMessage();
}

if ($errors) {
    fwrite(STDERR, "FAIL\n- " . implode("\n- ", $errors) . "\n");
    exit(1);
}

echo "OK: seeds and version.json\n";
