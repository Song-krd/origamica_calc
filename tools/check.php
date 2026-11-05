<?php
declare(strict_types=1);

$root = dirname(__DIR__);
$errors = [];

foreach (['digital','wideformat','system','module_catalog'] as $scope) {
    $path = $root . '/database/seeds/' . $scope . '.json';
    if (!is_file($path)) {
        $errors[] = "Нет seed: {$scope}";
        continue;
    }
    try {
        json_decode((string)file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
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
