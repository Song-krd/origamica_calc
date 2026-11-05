<?php
declare(strict_types=1);

/*
 * Собирает браузерные файлы из исходников (склейка по порядку имён):
 *   frontend/app/*.js     → assets/app.js
 *   frontend/styles/*.css → assets/app.css
 *
 *   php tools/build-assets.php          — пересобрать оба файла
 *   php tools/build-assets.php --check  — только проверить, что собранные файлы совпадают с исходниками
 *
 * JS-части — это куски одной функции-обёртки (() => { ... })(): первая часть её открывает,
 * последняя закрывает. Поэтому по отдельности части не являются корректным JS, проверяется
 * только собранный файл. CSS-части — обычные таблицы стилей дизайн-системы (см. docs/FRONTEND.md).
 * Править нужно исходники, не assets/app.js и assets/app.css. Node.js и сборщики не нужны.
 */

$root = dirname(__DIR__);
$check = in_array('--check', $argv, true);

$targets = [
    'assets/app.js' => ['frontend/app/*.js', "// СОБРАН ИЗ frontend/app/*.js командой php tools/build-assets.php — не править вручную.\n"],
    'assets/app.css' => ['frontend/styles/*.css', "/* СОБРАН ИЗ frontend/styles/*.css командой php tools/build-assets.php — не править вручную. */\n"],
];

$failed = false;
foreach ($targets as $target => [$pattern, $header]) {
    $files = glob($root . '/' . $pattern) ?: [];
    sort($files, SORT_STRING);
    if (!$files) {
        fwrite(STDERR, "Нет исходников {$pattern}.\n");
        exit(1);
    }
    $built = $header;
    foreach ($files as $file) {
        $built .= (string)file_get_contents($file);
    }
    $path = $root . '/' . $target;
    $current = is_file($path) ? (string)file_get_contents($path) : '';
    if ($check) {
        if ($built !== $current) {
            fwrite(STDERR, "{$target} не совпадает с {$pattern}. Похоже, правили собранный файл напрямую — перенесите правку в исходники и запустите php tools/build-assets.php.\n");
            $failed = true;
        } else {
            echo "{$target} совпадает с исходниками\n";
        }
        continue;
    }
    file_put_contents($path, $built);
    printf("%s собран: %d частей, %s КБ\n", $target, count($files), number_format(strlen($built) / 1024, 0, ',', ' '));
}
exit($failed ? 1 : 0);
