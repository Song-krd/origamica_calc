<?php
declare(strict_types=1);

/*
 * Текст описания релиза на GitHub: какой архив для чего, заметки к версии, контрольные суммы.
 *
 *   php tools/release-notes.php --base-version=2.8.0 [--dist=dist] > notes.md
 *
 * Используется автоматической публикацией (.github/workflows/release.yml), можно запускать и вручную.
 */

$root = dirname(__DIR__);
$opts = getopt('', ['base-version:', 'dist::']);
$baseVersion = (string)($opts['base-version'] ?? '');
$dist = rtrim((string)($opts['dist'] ?? $root . '/dist'), '/');

$version = json_decode((string)file_get_contents($root . '/version.json'), true, 512, JSON_THROW_ON_ERROR);
$v = (string)$version['version'];
$schema = (int)$version['schema_version'];
$notesFile = "{$root}/docs/releases/{$v}.md";
if (!is_file($notesFile)) {
    fwrite(STDERR, "Нет docs/releases/{$v}.md\n");
    exit(1);
}

$update = "calculator-v2-update-{$v}.zip";
$full = "calculator-v2-full-{$v}-clean-install.zip";
$from = $baseVersion !== '' ? "начиная с **{$baseVersion}**" : 'с предыдущего релиза';

// Release notes without their own top-level title (GitHub shows the release name instead).
$notes = preg_replace('/\A#\s[^\n]*\n+/u', '', (string)file_get_contents($notesFile));
// The wrapper below provides the «Что нового» heading and the doc banner is not for readers.
$notes = preg_replace('/^>[^\n]*\n+/mu', '', (string)$notes);
$notes = preg_replace('/\A##\s+Что нового\s*\n+/u', '', (string)$notes);
$notes = preg_replace('/^## /mu', '### ', (string)$notes);
$notes = trim((string)$notes);

$sums = [];
foreach ([$update, $full] as $file) {
    $path = "{$dist}/{$file}";
    if (!is_file($path)) {
        fwrite(STDERR, "Нет {$path}\n");
        exit(1);
    }
    $sums[] = hash_file('sha256', $path) . '  ' . $file;
}

echo <<<MD
## Что нового

{$notes}

## Какой файл скачать

- **{$update}** — обновление работающего сайта через раздел **«Обновление»** в режиме администратора. Подходит для версий {$from}.
- **{$full}** — **новая установка** на чистый сервер через `install.php`. Не ставьте его через «Обновление».

Перед обновлением сделайте резервную копию («Резервные копии → Создать резервную копию»). После установки обновите страницу с `Ctrl+F5`.

Версия приложения **{$v}**, схема базы данных **{$schema}**.

## Контрольные суммы SHA-256
MD;
echo "\n";
foreach ($sums as $line) {
    [$hash, $name] = explode('  ', $line, 2);
    echo "- {$name}: `{$hash}`\n";
}
