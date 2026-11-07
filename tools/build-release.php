<?php
declare(strict_types=1);

/*
 * Сборка релиза Calculator V2. Git не нужен: новая версия сравнивается с полным архивом
 * предыдущего релиза.
 *
 *   php tools/build-release.php --base=calculator-v2-full-2.6.0-clean-install.zip [--out=dist] [--skip-tests]
 *
 * Делает два архива из текущей папки проекта:
 *   calculator-v2-full-<версия>-clean-install.zip — весь продукт для новой установки;
 *   calculator-v2-update-<версия>.zip             — файлы, изменённые относительно base,
 *                                                    новые миграции и manifest.json
 *                                                    (диапазон совместимости, удаляемые файлы).
 * Перед сборкой: assets/app.js и assets/ui.css пересобираются из frontend/, php -l по всем PHP,
 * node --check по JS (если есть node), PHP-тесты. После сборки архивы проверяются:
 * обязательные файлы и все .htaccess на месте, секретов и рабочих данных нет.
 */

$root = dirname(__DIR__);
chdir($root);

$opts = getopt('', ['base:', 'out::', 'skip-tests']);
$baseZip = (string)($opts['base'] ?? '');
$out = rtrim((string)($opts['out'] ?? 'dist'), '/');
if ($baseZip === '' || !is_file($baseZip)) {
    fail('Укажите --base=<полный архив предыдущего релиза>, например --base=calculator-v2-full-2.6.0-clean-install.zip.');
}

step('Исходники фронтенда');
run('php tools/build-assets.php');
run('php tools/build-ui-css.php');

$files = productFiles($root, $out);
$base = zipContents($baseZip);
if (!isset($base['version.json'])) {
    fail("{$baseZip} не похож на полный архив калькулятора: в нём нет version.json.");
}
$version = json_decode((string)file_get_contents('version.json'), true, 512, JSON_THROW_ON_ERROR);
$baseVersion = json_decode($base['version.json'], true, 512, JSON_THROW_ON_ERROR);
$v = (string)$version['version'];
$bv = (string)$baseVersion['version'];
if (version_compare($v, $bv, '<=')) {
    fail("Версия {$v} должна быть больше версии base {$bv}. Обновите version.json.");
}
if (!is_file("docs/releases/{$v}.md")) {
    fail("Нет заметок к релизу docs/releases/{$v}.md.");
}
echo "  {$bv} → {$v}, схема БД {$baseVersion['schema_version']} → {$version['schema_version']}, файлов в продукте: " . count($files) . "\n";

step('Синтаксис');
foreach ($files as $file) {
    if (str_ends_with($file, '.php')) run('php -l ' . escapeshellarg($file));
}
$node = trim((string)shell_exec('command -v node 2>/dev/null'));
if ($node !== '') {
    foreach ($files as $file) {
        if (str_starts_with($file, 'assets/') && str_ends_with($file, '.js')) run('node --check ' . escapeshellarg($file));
    }
} else {
    echo "  node не найден — проверка JS пропущена\n";
}

if (!isset($opts['skip-tests'])) {
    step('PHP-тесты');
    foreach ($files as $test) {
        if (!preg_match('#^tests/[^/]+\.php$#', $test)) continue;
        $output = [];
        exec('php -d zend.assertions=1 -d assert.exception=1 ' . escapeshellarg($test) . ' 2>&1', $output, $code);
        $text = implode("\n", $output);
        if (str_contains($text, 'CALC_DISPOSABLE_TEST')) {
            echo "  пропущен (нужна отдельная БД): {$test}\n";
            continue;
        }
        if ($code !== 0) fail("Тест {$test} не прошёл:\n{$text}");
        echo "  ok {$test}\n";
    }
}

@mkdir($out, 0775, true);
$full = "{$out}/calculator-v2-full-{$v}-clean-install.zip";
$update = "{$out}/calculator-v2-update-{$v}.zip";
@unlink($full);
@unlink($update);

step('Полный архив');
$zip = openZip($full);
foreach ($files as $file) {
    $zip->addFile($file, $file);
}
$zip->close();
verifyFull($full);

step('Пакет обновления');
$changed = [];
foreach ($files as $file) {
    if (!shipsInUpdate($file)) continue;
    if (!isset($base[$file]) || $base[$file] !== file_get_contents($file)) $changed[] = $file;
}
foreach (['version.json', 'README.md', "docs/releases/{$v}.md"] as $always) {
    if (!in_array($always, $changed, true)) $changed[] = $always;
}
$obsolete = is_file('tools/obsolete-files.txt')
    ? array_filter(array_map('trim', file('tools/obsolete-files.txt')), static fn($l) => $l !== '' && !str_starts_with($l, '#'))
    : [];
$removedSinceBase = array_diff(array_keys($base), $files);
$delete = array_values(array_unique(array_filter(array_merge($removedSinceBase, $obsolete), static fn($f) => shipsInUpdate($f) && !in_array($f, $files, true))));
sort($delete);
$migrations = array_values(array_filter($changed, static fn($f) => preg_match('#^database/migrations/\d+_.*\.sql$#', $f) && !str_ends_with($f, '0001_initial.sql')));
sort($migrations);

$manifest = [
    'version' => $v,
    'package_type' => 'cumulative',
    'requires' => [
        'app' => ">={$bv} <{$v}",
        'schema' => '>=' . (int)$baseVersion['schema_version'] . ' <=' . (int)$version['schema_version'],
    ],
    'schema_version' => (int)$version['schema_version'],
    'notes' => releaseSummary("docs/releases/{$v}.md"),
    'migrations' => array_map(static fn($f) => 'migrations/' . basename($f), $migrations),
    'delete' => $delete,
];

$zip = openZip($update);
$zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n");
foreach ($changed as $file) {
    $zip->addFile($file, 'files/' . $file);
}
foreach ($migrations as $file) {
    $zip->addFile($file, 'migrations/' . basename($file));
}
$zip->close();
verifyUpdate($update, $manifest);

step('Готово');
printf("  %s (%s)\n  %s (%s): файлов %d, миграций %d, удаляется %d\n",
    $full, size($full), $update, size($update), count($changed), count($migrations), count($delete));
foreach ($changed as $f) echo "    файл: {$f}\n";
foreach ($delete as $f) echo "    удаляется: {$f}\n";
foreach ($migrations as $f) echo "    миграция: {$f}\n";

// ───────────────────────────────────────────────────────────────────────────────

/**
 * Everything that belongs to the product: the project folder minus local and working data
 * (installation config, storage contents except placeholders, build output, VCS, OS junk).
 * @return list<string>
 */
function productFiles(string $root, string $out): array
{
    $files = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $file) {
        if (!$file->isFile()) continue;
        $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($root) + 1));
        if (preg_match('#^(\.git/|\.github/|' . preg_quote($out, '#') . '/|node_modules/|\.claude/|\.agents/)#', $relative)) continue;
        if (preg_match('#(^|/)(\.DS_Store|Thumbs\.db)$|\.(sqlite|log|zip)$#', $relative)) continue;
        if ($relative === 'app/config/local.php' || $relative === 'storage/installed.lock') continue;
        if ($relative === 'skills-lock.json') continue; // .claude/ skills are developer tooling, not product
        if (str_starts_with($relative, 'storage/') && !preg_match('#^storage/(\.htaccess|[a-z]+/\.keep)$#', $relative)) continue;
        $files[] = $relative;
    }
    sort($files, SORT_STRING);
    return $files;
}

/** Paths an update may write: never local, storage or VCS files. */
function shipsInUpdate(string $file): bool
{
    return !preg_match('#^(storage/|app/config/local\.php$|\.git)#', $file);
}

/** @return array<string,string> path => contents */
function zipContents(string $path): array
{
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) fail("Не открыть {$path}.");
    $out = [];
    for ($i = 0; $i < $zip->numFiles; $i++) {
        $name = (string)$zip->getNameIndex($i);
        if (str_ends_with($name, '/')) continue;
        $out[$name] = (string)$zip->getFromIndex($i);
    }
    $zip->close();
    return $out;
}

function openZip(string $path): ZipArchive
{
    $zip = new ZipArchive();
    if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) fail('Не удалось создать ' . $path);
    return $zip;
}

function verifyFull(string $path): void
{
    $names = array_keys(zipContents($path));
    $required = ['index.php', 'api.php', 'install.php', 'version.json', 'README.md', '.htaccess', 'assets/app.js', 'assets/ui.css', 'assets/theme.js', 'assets/tailwind.css', 'assets/app.css',
        'app/.htaccess', 'database/.htaccess', 'docs/.htaccess', 'storage/.htaccess', 'tests/.htaccess', 'tools/.htaccess', 'frontend/.htaccess',
        'storage/backups/.keep', 'storage/updates/.keep', 'storage/tmp/.keep', 'app/config.example.php'];
    foreach ($required as $file) {
        if (!in_array($file, $names, true)) fail("В полном архиве нет {$file}.");
    }
    foreach ($names as $name) {
        if (preg_match('#^(app/config/local\.php|storage/installed\.lock)$|\.sqlite$|^storage/(backups|updates|tmp)/(?!\.keep$).+#', $name)) {
            fail("В полный архив попал рабочий или секретный файл: {$name}.");
        }
    }
    echo '  ok: ' . count($names) . " файлов, все .htaccess на месте, секретов нет\n";
}

function verifyUpdate(string $path, array $manifest): void
{
    $names = array_keys(zipContents($path));
    if (!in_array('manifest.json', $names, true)) fail('В пакете нет manifest.json.');
    foreach ($names as $name) {
        if ($name === 'manifest.json' || str_starts_with($name, 'migrations/')) continue;
        if (!str_starts_with($name, 'files/')) fail("Лишний путь в пакете: {$name}.");
        if (!shipsInUpdate(substr($name, 6))) fail("Пакет пытается заменить защищённый файл: " . substr($name, 6) . '.');
    }
    foreach ($manifest['migrations'] as $migration) {
        if (!in_array($migration, $names, true)) fail("Миграция {$migration} указана, но не упакована.");
    }
    echo '  ok: ' . count($names) . " записей, защищённых файлов нет\n";
}

function releaseSummary(string $notesFile): string
{
    foreach (file($notesFile) ?: [] as $line) {
        if (str_starts_with($line, '# ')) {
            $text = trim(preg_replace('/^#\s*[\d.]+\s*[—-]\s*/u', '', $line) ?? '');
            return mb_strtoupper(mb_substr($text, 0, 1)) . mb_substr($text, 1);
        }
    }
    return '';
}

function run(string $command): string
{
    $output = [];
    exec($command . ' 2>&1', $output, $code);
    $text = implode("\n", $output);
    if ($code !== 0) fail("Команда не выполнилась: {$command}\n{$text}");
    return $text . "\n";
}

function size(string $path): string
{
    return number_format(filesize($path) / 1024, 0, ',', ' ') . ' КБ';
}

function step(string $title): void
{
    echo "\n▸ {$title}\n";
}

function fail(string $message): never
{
    fwrite(STDERR, "\n✖ {$message}\n");
    exit(1);
}
