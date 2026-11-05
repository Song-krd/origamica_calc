<?php
declare(strict_types=1);

/*
 * Собирает assets/app.js из исходников frontend/app/*.js (склейка по порядку имён).
 *
 *   php tools/build-assets.php          — пересобрать assets/app.js
 *   php tools/build-assets.php --check  — только проверить, что app.js совпадает с исходниками
 *
 * Части — это куски одной функции-обёртки (() => { ... })(): первая часть её открывает,
 * последняя закрывает. Поэтому по отдельности части не являются корректным JS, проверяется
 * только собранный файл. Править нужно исходники, не assets/app.js.
 */

$root = dirname(__DIR__);
$target = $root . '/assets/app.js';
$check = in_array('--check', $argv, true);

$built = buildAppJs($root);
$current = is_file($target) ? (string)file_get_contents($target) : '';

if ($check) {
    if ($built !== $current) {
        fwrite(STDERR, "assets/app.js не совпадает с frontend/app/*.js. Похоже, правили собранный файл напрямую — перенесите правку в исходники и запустите php tools/build-assets.php.\n");
        exit(1);
    }
    echo "assets/app.js совпадает с исходниками\n";
    exit(0);
}

file_put_contents($target, $built);
printf("assets/app.js собран: %d частей, %s КБ\n", count(glob($root . '/frontend/app/*.js') ?: []), number_format(strlen($built) / 1024, 0, ',', ' '));

function buildAppJs(string $root): string
{
    $files = glob($root . '/frontend/app/*.js') ?: [];
    sort($files, SORT_STRING);
    if (!$files) {
        fwrite(STDERR, "Нет исходников в frontend/app/.\n");
        exit(1);
    }
    $header = "// СОБРАН ИЗ frontend/app/*.js командой php tools/build-assets.php — не править вручную.\n";
    $body = '';
    foreach ($files as $file) {
        $body .= (string)file_get_contents($file);
    }
    return $header . $body;
}
