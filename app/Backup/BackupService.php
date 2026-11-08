<?php
declare(strict_types=1);

namespace CalcV2\Backup;

use CalcV2\AuditLog;
use CalcV2\Bootstrap;
use CalcV2\Config\AppConfig;
use CalcV2\Configuration\ConfigRepository;
use CalcV2\Configuration\ConfigTransfer;
use CalcV2\Database;
use PDO;
use RuntimeException;
use ZipArchive;

final class BackupService
{
    private const BACKUP_FORMAT = 2;
    // Parent tables precede referencing tables for insert; deletion uses the reverse order.
    private const TABLES = ['system_settings', 'config_versions', 'config_documents', 'app_migrations',
        'app_releases', 'audit_log', 'backups', 'calculations', 'site_access_tokens', 'admin_remember_tokens',
        'users', 'user_remember_tokens'];
    /** Таблицы, которых нет в копиях до 2.30.0: при восстановлении такой копии текущие строки сохраняются. */
    private const OPTIONAL_TABLES = ['users', 'user_remember_tokens'];

    /** Paths that are environment-specific or volatile and must never be rolled back. */
    private const EXCLUDED_PATHS = [
        'storage',
        'app/config/local.php',
        '.git',
        'node_modules',
    ];

    public function create(string $type = 'manual'): array
    {
        $pdo = Database::connection();
        $version = AppConfig::version();
        $activeConfig = (new ConfigRepository())->activeVersion();
        $stamp = date('Ymd-His');
        $safeType = preg_replace('/[^a-z0-9_-]+/i', '-', $type) ?: 'manual';
        $fileName = "backup-{$stamp}-{$safeType}-" . bin2hex(random_bytes(4)) . ".zip";
        $backupDir = Bootstrap::root() . '/storage/backups';
        $this->ensureDirectory($backupDir);
        $path = $backupDir . '/' . $fileName;

        $pdo->beginTransaction();
        try {
            $payload = $this->exportDatabase($pdo);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        $databaseJson = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $projectFiles = $this->projectFiles();
        $fileManifest = [];
        foreach ($projectFiles as $relative => $absolute) {
            $fileManifest[] = [
                'path' => $relative,
                'size' => filesize($absolute) ?: 0,
                'sha256' => hash_file('sha256', $absolute),
            ];
        }

        $manifest = [
            'format' => self::BACKUP_FORMAT,
            'backup_scope' => 'full',
            'created_at' => date(DATE_ATOM),
            'type' => $type,
            'app_version' => $version['version'] ?? 'unknown',
            'schema_version' => $version['schema_version'] ?? null,
            'config_version' => $activeConfig ? (int)$activeConfig['version_no'] : null,
            'db_prefix' => AppConfig::prefix(),
            'database_sha256' => hash('sha256', $databaseJson),
            'files_count' => count($fileManifest),
            'excluded_paths' => self::EXCLUDED_PATHS,
        ];

        $zip = new ZipArchive();
        if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Не удалось создать ZIP резервной копии.');
        }
        try {
            $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
            $zip->addFromString('database.json', $databaseJson);
            $zip->addFromString('files-manifest.json', json_encode(['files' => $fileManifest], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
            foreach ($projectFiles as $relative => $absolute) {
                if (!$zip->addFile($absolute, 'files/' . $relative)) {
                    throw new RuntimeException('Не удалось добавить файл в backup: ' . $relative);
                }
            }
        } finally {
            $zip->close();
        }

        $size = filesize($path) ?: 0;
        $sha = hash_file('sha256', $path);
        $table = Database::table('backups');
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`file_name`,`backup_type`,`size_bytes`,`sha256`,`app_version`,`config_version`,`created_at`) VALUES (?,?,?,?,?,?,NOW())");
        $stmt->execute([$fileName, $type, $size, $sha, (string)($manifest['app_version']), $manifest['config_version']]);
        $id = (int)$pdo->lastInsertId();
        AuditLog::write('admin', 'backup_created', ['id' => $id, 'file' => $fileName, 'type' => $type, 'scope' => 'full']);

        $offsite = null;
        if (OffsiteBackup::isConfigured()) {
            $offsite = OffsiteBackup::upload($path);
            AuditLog::write('system', $offsite['ok'] ? 'backup_offsite_ok' : 'backup_offsite_failed', ['id' => $id, 'message' => $offsite['message']]);
        }

        return [
            'offsite' => $offsite,
            'id' => $id,
            'file_name' => $fileName,
            'size_bytes' => $size,
            'sha256' => $sha,
            'backup_scope' => 'full',
            'schema_version' => $manifest['schema_version'],
        ];
    }

    public function list(): array
    {
        $this->syncRegistry();
        $pdo = Database::connection();
        $table = Database::table('backups');
        $rows = $pdo->query("SELECT `id`,`file_name`,`backup_type`,`size_bytes`,`sha256`,`app_version`,`config_version`,`created_at` FROM `{$table}` ORDER BY `id` DESC LIMIT 100")->fetchAll();
        foreach ($rows as &$row) {
            $path = Bootstrap::root() . '/storage/backups/' . (string)$row['file_name'];
            $meta = is_file($path) ? $this->readManifest($path) : [];
            $row['backup_scope'] = (string)($meta['backup_scope'] ?? ((int)($meta['format'] ?? 1) >= 2 ? 'full' : 'database'));
            $row['schema_version'] = $meta['schema_version'] ?? null;
            $row['format'] = (int)($meta['format'] ?? 1);
        }
        unset($row);
        return $rows;
    }

    public function pathById(int $id): string
    {
        $this->syncRegistry();
        $pdo = Database::connection();
        $table = Database::table('backups');
        $stmt = $pdo->prepare("SELECT `file_name` FROM `{$table}` WHERE `id`=? LIMIT 1");
        $stmt->execute([$id]);
        $file = (string)($stmt->fetchColumn() ?: '');
        if ($file === '' || basename($file) !== $file) {
            throw new RuntimeException('Резервная копия не найдена.');
        }
        $path = Bootstrap::root() . '/storage/backups/' . $file;
        if (!is_file($path)) {
            throw new RuntimeException('Файл резервной копии отсутствует.');
        }
        return $path;
    }

    /** Удаляет резервную копию: файл и запись в реестре. */
    public function delete(int $id): void
    {
        $path = $this->pathById($id);
        if (!unlink($path)) {
            throw new RuntimeException('Не удалось удалить файл резервной копии.');
        }
        $table = Database::table('backups');
        Database::connection()->prepare("DELETE FROM `{$table}` WHERE `id`=?")->execute([$id]);
        AuditLog::write('admin', 'backup_deleted', ['id' => $id, 'file' => basename($path)]);
    }

    /**
     * Удаляет копии старше $olderThanDays дней, но всегда оставляет $keepLatest самых новых.
     * Возвращает число удалённых копий.
     */
    public function prune(int $olderThanDays, int $keepLatest = 3): int
    {
        if ($olderThanDays < 1) return 0;
        $this->syncRegistry();
        $table = Database::table('backups');
        $pdo = Database::connection();
        $rows = $pdo->query("SELECT `id`,`file_name`,`created_at` FROM `{$table}` ORDER BY `created_at` DESC,`id` DESC")->fetchAll();
        $cutoff = time() - $olderThanDays * 86400;
        $deleted = 0;
        foreach (array_slice($rows, max(0, $keepLatest)) as $row) {
            if ((strtotime((string)$row['created_at']) ?: PHP_INT_MAX) >= $cutoff) continue;
            try {
                $this->delete((int)$row['id']);
                $deleted++;
            } catch (\Throwable) {
                // Файл занят или уже удалён — пропускаем, остальные копии чистим дальше.
            }
        }
        return $deleted;
    }

    public function restoreById(int $id): void
    {
        $path = $this->pathById($id);
        $manifest = $this->readManifest($path);
        $this->restoreFromPath($path);
        AuditLog::write('admin', 'backup_restored', [
            'id' => $id,
            'file' => basename($path),
            'scope' => $manifest['backup_scope'] ?? 'database',
        ]);
    }


    public function storeUploadedArchive(array $file): array
    {
        $error = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Не удалось загрузить архив резервной копии. Код загрузки: ' . $error);
        }
        $tmp = (string)($file['tmp_name'] ?? '');
        $original = basename((string)($file['name'] ?? 'backup.zip'));
        $size = (int)($file['size'] ?? 0);
        if ($tmp === '' || !is_file($tmp) || $size < 1) {
            throw new RuntimeException('Архив резервной копии пуст или недоступен.');
        }
        if (strtolower(pathinfo($original, PATHINFO_EXTENSION)) !== 'zip') {
            throw new RuntimeException('Для восстановления требуется ZIP-архив backup.');
        }

        $this->validateBackupArchive($tmp);

        $backupDir = Bootstrap::root() . '/storage/backups';
        $this->ensureDirectory($backupDir);
        $safeBase = preg_replace('/[^a-z0-9._-]+/i', '-', pathinfo($original, PATHINFO_FILENAME)) ?: 'backup';
        $fileName = 'imported-' . date('Ymd-His') . '-' . trim($safeBase, '-_.') . '.zip';
        $target = $backupDir . '/' . $fileName;
        $counter = 1;
        while (is_file($target)) {
            $fileName = 'imported-' . date('Ymd-His') . '-' . trim($safeBase, '-_.') . '-' . $counter++ . '.zip';
            $target = $backupDir . '/' . $fileName;
        }
        $moved = is_uploaded_file($tmp) ? move_uploaded_file($tmp, $target) : copy($tmp, $target);
        if (!$moved) {
            throw new RuntimeException('Не удалось сохранить загруженный backup в storage/backups.');
        }
        @chmod($target, 0664);
        $manifest = $this->readManifest($target);
        AuditLog::write('admin', 'backup_archive_uploaded', [
            'file' => $fileName,
            'original_name' => $original,
            'size_bytes' => filesize($target) ?: $size,
            'app_version' => $manifest['app_version'] ?? null,
            'config_version' => $manifest['config_version'] ?? null,
            'scope' => $manifest['backup_scope'] ?? 'database',
        ]);
        return [
            'path' => $target,
            'file_name' => $fileName,
            'manifest' => $manifest,
            'size_bytes' => filesize($target) ?: $size,
        ];
    }

    public function validateBackupArchive(string $path): array
    {
        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException('Не удалось открыть ZIP резервной копии.');
        }
        try {
            $rawDb = $zip->getFromName('database.json');
            if ($rawDb === false) {
                throw new RuntimeException('Это не backup Calculator V2: отсутствует database.json.');
            }
            $payload = json_decode($rawDb, true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($payload) || !isset($payload['tables']) || !is_array($payload['tables'])) {
                throw new RuntimeException('Некорректный database.json в архиве.');
            }
            $this->validatedTables($payload);
            $manifestRaw = $zip->getFromName('manifest.json');
            $manifest = $manifestRaw !== false ? json_decode($manifestRaw, true, 512, JSON_THROW_ON_ERROR) : ['format' => 1,'backup_scope' => 'database'];
            if (!is_array($manifest)) {
                throw new RuntimeException('Некорректный manifest.json в архиве.');
            }
            $isFull = (int)($manifest['format'] ?? 1) >= 2 && ($manifest['backup_scope'] ?? '') === 'full';
            if ($isFull && $zip->getFromName('files-manifest.json') === false) {
                throw new RuntimeException('Полный backup повреждён: отсутствует files-manifest.json.');
            }
            return $manifest;
        } finally {
            $zip->close();
        }
    }

    public function restoreFromPath(string $path): void
    {
        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException('Не удалось открыть резервную копию.');
        }

        $manifestRaw = $zip->getFromName('manifest.json');
        $manifest = $manifestRaw !== false ? json_decode($manifestRaw, true, 512, JSON_THROW_ON_ERROR) : [];
        $raw = $zip->getFromName('database.json');
        if ($raw === false) {
            $zip->close();
            throw new RuntimeException('В резервной копии отсутствует database.json.');
        }
        $payload = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($payload) || !isset($payload['tables']) || !is_array($payload['tables'])) {
            $zip->close();
            throw new RuntimeException('Некорректный формат database.json.');
        }

        if (isset($manifest['database_sha256']) && !hash_equals((string)$manifest['database_sha256'], hash('sha256', $raw))) {
            throw new RuntimeException('Контрольная сумма данных базы не совпадает.');
        }
        $tables = $this->validatedTables($payload);
        $isFull = (int)($manifest['format'] ?? 1) >= 2 && ($manifest['backup_scope'] ?? '') === 'full';
        $stageDir = null;
        $backedFiles = [];
        if ($isFull) {
            $filesRaw = $zip->getFromName('files-manifest.json');
            if ($filesRaw === false) {
                $zip->close();
                throw new RuntimeException('Полная резервная копия повреждена: отсутствует files-manifest.json.');
            }
            $filesPayload = json_decode($filesRaw, true, 512, JSON_THROW_ON_ERROR);
            $entries = $filesPayload['files'] ?? null;
            if (!is_array($entries) || !$entries || count($entries) !== (int)($manifest['files_count'] ?? -1)
                || array_diff(['index.php','api.php','app/Bootstrap.php','version.json'], array_column($entries, 'path'))) {
                $zip->close();
                throw new RuntimeException('Некорректный files-manifest.json.');
            }
            $tmpRoot = Bootstrap::root() . '/storage/tmp';
            $this->ensureDirectory($tmpRoot);
            $stageDir = $tmpRoot . '/backup-restore-' . bin2hex(random_bytes(6));
            $this->ensureDirectory($stageDir);
            foreach ($entries as $entry) {
                $relative = $this->normalizeRelative((string)($entry['path'] ?? ''));
                if ($relative === '' || $this->isExcluded($relative) || isset($backedFiles[$relative]) || str_starts_with($relative, '.originals/')) {
                    $zip->close();
                    $this->removeTree($stageDir);
                    throw new RuntimeException('Backup содержит недопустимый путь: ' . $relative);
                }
                $content = $zip->getFromName('files/' . $relative);
                if ($content === false) {
                    $zip->close();
                    $this->removeTree($stageDir);
                    throw new RuntimeException('В backup отсутствует файл: ' . $relative);
                }
                $expected = (string)($entry['sha256'] ?? '');
                if (!hash_equals($expected, hash('sha256', $content))) {
                    $zip->close();
                    $this->removeTree($stageDir);
                    throw new RuntimeException('Контрольная сумма файла не совпадает: ' . $relative);
                }
                $target = $stageDir . '/' . $relative;
                @mkdir(dirname($target), 0775, true);
                if (file_put_contents($target, $content) === false) {
                    $zip->close();
                    $this->removeTree($stageDir);
                    throw new RuntimeException('Не удалось подготовить файл к восстановлению: ' . $relative);
                }
                $backedFiles[$relative] = true;
            }
        }
        $zip->close();

        $pdo = Database::connection();
        $originals = [];
        $pdo->beginTransaction();
        try {
            $this->restoreRows($pdo, $tables);
            if ($isFull && $stageDir !== null) {
                $root = Bootstrap::root();
                $files = $this->projectFiles();
                $paths = array_unique(array_merge(array_keys($files), array_keys($backedFiles)));
                foreach ($paths as $relative) {
                    $target = $root . '/' . $relative;
                    $original = $stageDir . '/.originals/' . $relative;
                    if (isset($files[$relative])) {
                        $this->ensureDirectory(dirname($original));
                        if (!copy($target, $original)) throw new RuntimeException('Не удалось сохранить исходный файл: ' . $relative);
                        $originals[$relative] = $original;
                    } else {
                        $originals[$relative] = null;
                    }
                    if (isset($backedFiles[$relative])) {
                        $this->ensureDirectory(dirname($target));
                        if (!copy($stageDir . '/' . $relative, $target)) throw new RuntimeException('Не удалось восстановить файл: ' . $relative);
                    } elseif (!unlink($target)) {
                        throw new RuntimeException('Не удалось удалить файл: ' . $relative);
                    }
                }
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            foreach (array_reverse($originals, true) as $relative => $original) {
                $target = Bootstrap::root() . '/' . $relative;
                if ($original !== null) copy($original, $target);
                elseif (is_file($target)) unlink($target);
            }
            throw $e;
        } finally {
            if ($stageDir !== null) $this->removeTree($stageDir);
        }
    }

    private function validatedTables(array $payload): array
    {
        $ordered = $this->projectTables();
        $tables = [];
        foreach ($payload['tables'] as $entry) {
            $name = $entry['name'] ?? '';
            if (!in_array($name, $ordered, true) || isset($tables[$name]) || !is_array($entry['rows'] ?? null)
                || !is_array($entry['columns'] ?? null)) {
                throw new RuntimeException('Чужая, повторная или повреждённая таблица в резервной копии.');
            }
            $columns = Database::connection()->query("SHOW COLUMNS FROM `{$name}`")->fetchAll(PDO::FETCH_COLUMN);
            // A copy made before a schema upgrade may lack columns added later (they are
            // nullable), but it must never contain columns this installation doesn't know.
            if (array_diff($entry['columns'], $columns)) throw new RuntimeException('Несовместимая структура таблицы: ' . $name);
            $backupColumns = $entry['columns'];
            foreach ($entry['rows'] as $row) {
                if (!is_array($row) || count($row) !== count($backupColumns) || array_diff($backupColumns, array_keys($row))) {
                    throw new RuntimeException('Неполная строка в таблице: ' . $name);
                }
            }
            $tables[$name] = $entry;
        }
        $required = array_diff($ordered, array_map([Database::class, 'table'], self::OPTIONAL_TABLES));
        if (array_diff($required, array_keys($tables))) throw new RuntimeException('В архиве отсутствуют обязательные таблицы калькулятора.');
        $active = array_values(array_filter($tables[Database::table('config_versions')]['rows'], static fn($row) => $row['status'] === 'published'));
        if (count($active) !== 1) throw new RuntimeException('В архиве отсутствует однозначная опубликованная редакция.');
        $scopes = [];
        foreach ($tables[Database::table('config_documents')]['rows'] as $row) {
            $document = json_decode($row['data_json'], true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($document)) throw new RuntimeException('Повреждён документ конфигурации.');
            if ((int)$row['version_id'] === (int)$active[0]['id']) $scopes[] = $row['scope'];
        }
        if (array_diff(ConfigTransfer::SCOPES, $scopes)) throw new RuntimeException('Опубликованная конфигурация неполна.');
        $usersTable = Database::table('users');
        if (isset($tables[$usersTable])) {
            $admins = array_filter($tables[$usersTable]['rows'], static fn($row) => ($row['role'] ?? '') === 'admin' && (int)($row['is_active'] ?? 0) === 1);
            if (!$admins) throw new RuntimeException('В архиве нет активного администратора.');
        } else {
            // Копия до 2.30.0: пользователи остаются текущими, но вход администратора должен быть.
            $count = (int)Database::connection()->query("SELECT COUNT(*) FROM `{$usersTable}` WHERE `role`='admin' AND `is_active`=1")->fetchColumn();
            if ($count < 1) throw new RuntimeException('Нет активного администратора для входа после восстановления.');
        }
        return $tables;
    }

    private function restoreRows(PDO $pdo, array $tables): void
    {
        $ordered = $this->projectTables();
        // Restore replaces data, not table structure: migrations already applied to the
        // current schema stay registered, otherwise the next update would re-run them.
        $migrationsTable = Database::table('app_migrations');
        $appliedNow = $pdo->query("SELECT `migration`,`applied_at` FROM `{$migrationsTable}`")->fetchAll(PDO::FETCH_KEY_PAIR);
        $present = array_values(array_filter($ordered, static fn($name) => isset($tables[$name])));
        foreach (array_reverse($present) as $name) $pdo->exec("DELETE FROM `{$name}`");
        foreach ($present as $name) {
            $entry = $tables[$name];
            $columns = $entry['columns'];
            $fields = '`' . implode('`,`', $columns) . '`';
            $marks = implode(',', array_fill(0, count($columns), '?'));
            $stmt = $pdo->prepare("INSERT INTO `{$name}` ({$fields}) VALUES ({$marks})");
            foreach ($entry['rows'] as $row) $stmt->execute(array_map(static fn($col) => $row[$col], $columns));
        }
        $restored = $pdo->query("SELECT `migration` FROM `{$migrationsTable}`")->fetchAll(PDO::FETCH_COLUMN);
        $keep = $pdo->prepare("INSERT INTO `{$migrationsTable}` (`migration`,`applied_at`) VALUES (?,?)");
        foreach ($appliedNow as $migration => $appliedAt) {
            if (!in_array($migration, $restored, true)) $keep->execute([$migration, $appliedAt]);
        }
    }

    private function syncRegistry(): void
    {
        $backupDir = Bootstrap::root() . '/storage/backups';
        $this->ensureDirectory($backupDir);
        $files = glob($backupDir . '/*.zip') ?: [];
        if (!$files) return;

        $pdo = Database::connection();
        $table = Database::table('backups');
        $known = [];
        foreach ($pdo->query("SELECT `file_name` FROM `{$table}`")->fetchAll(PDO::FETCH_COLUMN) as $name) {
            $known[(string)$name] = true;
        }
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`file_name`,`backup_type`,`size_bytes`,`sha256`,`app_version`,`config_version`,`created_at`) VALUES (?,?,?,?,?,?,?)");
        foreach ($files as $path) {
            $fileName = basename($path);
            if (isset($known[$fileName])) continue;
            try {
                $manifest = $this->readManifest($path);
            } catch (\Throwable) {
                continue;
            }
            $createdAt = isset($manifest['created_at']) ? date('Y-m-d H:i:s', strtotime((string)$manifest['created_at']) ?: filemtime($path)) : date('Y-m-d H:i:s', filemtime($path));
            $stmt->execute([
                $fileName,
                (string)($manifest['type'] ?? 'recovered'),
                filesize($path) ?: 0,
                hash_file('sha256', $path),
                (string)($manifest['app_version'] ?? 'unknown'),
                isset($manifest['config_version']) ? (int)$manifest['config_version'] : null,
                $createdAt,
            ]);
        }
    }

    private function readManifest(string $path): array
    {
        $zip = new ZipArchive();
        if ($zip->open($path) !== true) {
            throw new RuntimeException('Не удалось открыть backup manifest.');
        }
        $raw = $zip->getFromName('manifest.json');
        $zip->close();
        if ($raw === false) return ['format' => 1, 'backup_scope' => 'database'];
        $manifest = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        return is_array($manifest) ? $manifest : ['format' => 1, 'backup_scope' => 'database'];
    }

    private function projectFiles(): array
    {
        $root = Bootstrap::root();
        $result = [];
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS),
            \RecursiveIteratorIterator::LEAVES_ONLY
        );
        foreach ($iterator as $file) {
            if (!$file->isFile()) continue;
            $absolute = $file->getPathname();
            $relative = $this->normalizeRelative(substr($absolute, strlen($root) + 1));
            if ($relative === '' || $this->isExcluded($relative)) continue;
            $result[$relative] = $absolute;
        }
        ksort($result);
        return $result;
    }

    private function isExcluded(string $relative): bool
    {
        foreach (self::EXCLUDED_PATHS as $excluded) {
            if ($relative === $excluded || str_starts_with($relative, $excluded . '/')) {
                return true;
            }
        }
        return false;
    }

    private function normalizeRelative(string $relative): string
    {
        $relative = ltrim(str_replace('\\', '/', $relative), '/');
        if ($relative === '' || preg_match('#(^|/)\.\.(/|$)#', $relative) || str_contains($relative, "\0")) {
            return '';
        }
        return $relative;
    }

    private function ensureDirectory(string $dir): void
    {
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new RuntimeException('Не удалось создать каталог резервных копий. Проверьте права на запись storage.');
        }
        if (!is_writable($dir)) {
            throw new RuntimeException('Каталог storage недоступен для записи.');
        }
    }

    private function exportDatabase(PDO $pdo): array
    {
        $tables = [];
        foreach ($this->projectTables() as $table) {
            $quoted = '`' . str_replace('`', '``', $table) . '`';
            $createRow = $pdo->query("SHOW CREATE TABLE {$quoted}")->fetch(PDO::FETCH_NUM);
            if (!$createRow || !isset($createRow[1])) {
                throw new RuntimeException("Не удалось получить структуру таблицы {$table}.");
            }
            $columns = [];
            foreach ($pdo->query("SHOW COLUMNS FROM {$quoted}")->fetchAll() as $col) {
                $columns[] = $col['Field'];
            }
            $rows = $pdo->query("SELECT * FROM {$quoted}")->fetchAll();
            $tables[] = [
                'name' => $table,
                'create_sql' => $createRow[1],
                'columns' => $columns,
                'rows' => $rows,
            ];
        }
        return ['format' => 1, 'tables' => $tables];
    }

    private function projectTables(): array
    {
        return array_map([Database::class, 'table'], self::TABLES);
    }

    private function removeTree(string $dir): void
    {
        if (!is_dir($dir)) return;
        $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS), \RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($it as $file) {
            $file->isDir() ? @rmdir($file->getPathname()) : @unlink($file->getPathname());
        }
        @rmdir($dir);
    }
}
