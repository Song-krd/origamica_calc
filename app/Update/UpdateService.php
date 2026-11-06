<?php
declare(strict_types=1);

namespace CalcV2\Update;

use CalcV2\AuditLog;
use CalcV2\Backup\BackupService;
use CalcV2\Bootstrap;
use CalcV2\Config\AppConfig;
use CalcV2\Database;
use RuntimeException;
use ZipArchive;

final class UpdateService
{
    private const FORBIDDEN_TARGETS = [
        'app/config/local.php',
        'storage/installed.lock',
    ];

    private const MAX_ENTRIES = 20000;
    private const MAX_UNPACKED = 268435456;

    public function applyUploaded(array $upload): array
    {
        if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Файл обновления не загружен.');
        }
        $tmp = (string)$upload['tmp_name'];
        $original = basename((string)($upload['name'] ?? 'update.zip'));
        if (!str_ends_with(strtolower($original), '.zip')) {
            throw new RuntimeException('Пакет обновления должен быть ZIP-файлом.');
        }

        $root = Bootstrap::root();
        $updatesDir = $root . '/storage/updates';
        $tmpDir = $root . '/storage/tmp';
        $this->ensureDirectory($updatesDir, 'storage/updates');
        $this->ensureDirectory($tmpDir, 'storage/tmp');
        $safeOriginal = preg_replace('/[^a-zA-Z0-9._-]/', '-', $original) ?: 'update.zip';
        $store = $updatesDir . '/' . date('Ymd-His') . '-' . bin2hex(random_bytes(3)) . '-' . $safeOriginal;
        if (!move_uploaded_file($tmp, $store)) {
            if (!copy($tmp, $store)) {
                throw new RuntimeException('Не удалось сохранить пакет обновления.');
            }
        }

        return $this->applyPackage($store);
    }

    public function applyPackage(string $packagePath): array
    {
        $dir = Bootstrap::root() . '/storage/tmp';
        $this->ensureDirectory($dir, 'storage/tmp');
        $lock = fopen($dir . '/update-install.lock', 'c');
        if ($lock === false) throw new RuntimeException('Не удалось создать блокировку обновления.');
        if (!flock($lock, LOCK_EX | LOCK_NB)) {
            fclose($lock);
            throw new RuntimeException('Другое обновление уже устанавливается. Дождитесь его завершения.');
        }
        try { return $this->applyLockedPackage($packagePath); }
        finally { flock($lock, LOCK_UN); fclose($lock); }
    }

    private function applyLockedPackage(string $packagePath): array
    {
        $root = Bootstrap::root();
        $zip = new ZipArchive();
        if ($zip->open($packagePath) !== true) {
            throw new RuntimeException('Не удалось открыть пакет обновления.');
        }
        $this->validateZipEntries($zip);
        $manifestRaw = $zip->getFromName('manifest.json');
        if ($manifestRaw === false) {
            $zip->close();
            throw new RuntimeException('В пакете отсутствует manifest.json.');
        }
        $manifest = json_decode($manifestRaw, true, 512, JSON_THROW_ON_ERROR);
        $this->validateManifest($manifest);

        // Another request could have finished an update while this package downloaded.
        $current = json_decode((string)file_get_contents($root . '/version.json'), true, 512, JSON_THROW_ON_ERROR);
        $this->assertPackageCompatibility($manifest, $current);

        $backupService = new BackupService();
        $dbBackup = $backupService->create('pre-update-' . (string)$manifest['version']);
        $tmpRoot = $root . '/storage/tmp';
        $this->ensureDirectory($tmpRoot, 'storage/tmp');
        $rollbackDir = $tmpRoot . '/update-rollback-' . bin2hex(random_bytes(6));
        $stageDir = $tmpRoot . '/update-stage-' . bin2hex(random_bytes(6));
        $this->ensureDirectory($rollbackDir, 'каталог rollback');
        $this->ensureDirectory($stageDir, 'каталог staging');

        $touched = [];
        try {
            if (!$zip->extractTo($stageDir)) {
                throw new RuntimeException('Не удалось распаковать пакет в staging.');
            }
            $zip->close();

            $filesRoot = $stageDir . '/files';
            if (is_dir($filesRoot)) {
                $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($filesRoot, \FilesystemIterator::SKIP_DOTS));
                foreach ($iterator as $file) {
                    if (!$file->isFile()) {
                        continue;
                    }
                    $relative = str_replace('\\', '/', substr($file->getPathname(), strlen($filesRoot) + 1));
                    $this->assertTargetAllowed($relative);
                    $target = $root . '/' . $relative;
                    $rollback = $rollbackDir . '/' . $relative;
                    if (is_file($target)) {
                        @mkdir(dirname($rollback), 0775, true);
                        if (!copy($target, $rollback)) {
                            throw new RuntimeException("Не удалось подготовить rollback для {$relative}.");
                        }
                        $touched[$relative] = 'existing';
                    } else {
                        $touched[$relative] = 'new';
                    }
                    @mkdir(dirname($target), 0775, true);
                    if (!copy($file->getPathname(), $target)) {
                        throw new RuntimeException("Не удалось обновить {$relative}.");
                    }
                }
            }

            // Files removed from the product: backed up to rollback first, then deleted.
            foreach ($this->deletions($manifest, $filesRoot) as $relative) {
                $target = $root . '/' . $relative;
                if (!is_file($target)) {
                    continue;
                }
                $rollback = $rollbackDir . '/' . $relative;
                @mkdir(dirname($rollback), 0775, true);
                if (!copy($target, $rollback)) {
                    throw new RuntimeException("Не удалось подготовить rollback для {$relative}.");
                }
                $touched[$relative] = 'existing';
                if (!unlink($target)) {
                    throw new RuntimeException("Не удалось удалить устаревший файл {$relative}.");
                }
            }

            foreach ((array)($manifest['migrations'] ?? []) as $migration) {
                $this->applyMigration($stageDir, (string)$migration);
            }

            $releaseTable = Database::table('app_releases');
            $pdo = Database::connection();
            $pdo->exec("UPDATE `{$releaseTable}` SET `status`='archived' WHERE `status`='active'");
            $stmt = $pdo->prepare("INSERT INTO `{$releaseTable}` (`version`,`schema_version`,`status`,`notes`,`installed_at`) VALUES (?,?, 'active', ?, NOW())");
            $stmt->execute([(string)$manifest['version'], (int)($manifest['schema_version'] ?? $current['schema_version']), (string)($manifest['notes'] ?? '')]);
            AuditLog::write('admin', 'update_applied', ['from' => $current['version'], 'to' => $manifest['version'], 'backup_id' => $dbBackup['id']]);
            $this->removeTree($stageDir);
            $this->removeTree($rollbackDir);
            return ['version' => $manifest['version'], 'backup_id' => $dbBackup['id']];
        } catch (\Throwable $e) {
            if ($zip instanceof ZipArchive) {
                @$zip->close();
            }
            foreach ($touched as $relative => $state) {
                $target = $root . '/' . $relative;
                if ($state === 'existing') {
                    $rollback = $rollbackDir . '/' . $relative;
                    if (is_file($rollback)) {
                        @mkdir(dirname($target), 0775, true);
                        @copy($rollback, $target);
                    }
                } elseif ($state === 'new') {
                    @unlink($target);
                }
            }
            try {
                $backupService->restoreFromPath($backupService->pathById((int)$dbBackup['id']));
            } catch (\Throwable) {
            }
            $this->removeTree($stageDir);
            $this->removeTree($rollbackDir);
            throw $e;
        }
    }


    private function ensureDirectory(string $dir, string $label): void
    {
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new RuntimeException('Не удалось создать ' . $label . '. Проверьте права на запись каталога storage.');
        }
        if (!is_writable($dir)) {
            throw new RuntimeException($label . ' недоступен для записи. Проверьте права каталога storage.');
        }
    }

    private function validateManifest(array $manifest): void
    {
        if (!isset($manifest['version']) || !is_string($manifest['version']) || trim($manifest['version']) === '') {
            throw new RuntimeException('В manifest.json не задана версия.');
        }
        if (isset($manifest['migrations']) && !is_array($manifest['migrations'])) {
            throw new RuntimeException('manifest.migrations должен быть массивом.');
        }
        if (isset($manifest['from']) && !is_array($manifest['from'])) {
            throw new RuntimeException('manifest.from должен быть массивом.');
        }
        if (isset($manifest['requires']) && !is_array($manifest['requires'])) {
            throw new RuntimeException('manifest.requires должен быть объектом.');
        }
        if (isset($manifest['delete']) && (!is_array($manifest['delete']) || array_filter($manifest['delete'], static fn($v) => !is_string($v)))) {
            throw new RuntimeException('manifest.delete должен быть списком путей.');
        }
    }

    /** @return list<string> Safe relative paths from manifest.delete that the package doesn't also ship. */
    private function deletions(array $manifest, string $filesRoot): array
    {
        $out = [];
        foreach ((array)($manifest['delete'] ?? []) as $path) {
            $relative = ltrim(str_replace('\\', '/', trim((string)$path)), '/');
            if ($relative === '' || preg_match('#(^|/)\.\.(/|$)#', $relative) || str_ends_with($relative, '/')) {
                throw new RuntimeException('Некорректный путь в manifest.delete: ' . $path);
            }
            $this->assertTargetAllowed($relative);
            if (is_file($filesRoot . '/' . $relative)) {
                continue;
            }
            $out[] = $relative;
        }
        return array_values(array_unique($out));
    }

    private function assertPackageCompatibility(array $manifest, array $current): void
    {
        $currentVersion = (string)($current['version'] ?? '0.0.0');
        $currentSchema = (int)($current['schema_version'] ?? 0);
        $targetVersion = (string)$manifest['version'];

        // Normal update packages only move forward. A downgrade belongs to backup/restore,
        // where both files and database are restored as one known-good snapshot.
        if (version_compare($targetVersion, $currentVersion, '<=')) {
            throw new RuntimeException('Версия пакета ' . $targetVersion . ' должна быть новее установленной версии ' . $currentVersion . '.');
        }

        // New manifests use ranges. This allows cumulative releases to skip intermediate
        // application versions without maintaining a huge exact `from` list.
        $requires = (array)($manifest['requires'] ?? []);
        if ($requires !== []) {
            $appRange = trim((string)($requires['app'] ?? ''));
            if ($appRange !== '' && !$this->matchesVersionRange($currentVersion, $appRange)) {
                throw new RuntimeException('Текущая версия ' . $currentVersion . ' не входит в диапазон совместимости пакета: ' . $appRange . '.');
            }
            $schemaRange = trim((string)($requires['schema'] ?? ''));
            if ($schemaRange !== '' && !$this->matchesNumericRange($currentSchema, $schemaRange)) {
                throw new RuntimeException('Схема БД ' . $currentSchema . ' не входит в диапазон совместимости пакета: ' . $schemaRange . '.');
            }
            return;
        }

        // Backward compatibility with dev.1–dev.22 packages.
        $allowedFrom = (array)($manifest['from'] ?? []);
        if ($allowedFrom && !in_array($currentVersion, $allowedFrom, true)) {
            throw new RuntimeException('Пакет не предназначен для текущей версии ' . $currentVersion . '.');
        }
    }

    private function matchesVersionRange(string $version, string $range): bool
    {
        foreach (preg_split('/\s+/', trim($range)) ?: [] as $constraint) {
            if ($constraint === '') {
                continue;
            }
            if (!preg_match('/^(>=|<=|>|<|=)?(.+)$/', $constraint, $m)) {
                throw new RuntimeException('Некорректный диапазон версии в manifest.json: ' . $range);
            }
            $operator = $m[1] !== '' ? $m[1] : '=';
            $required = trim($m[2]);
            if ($required === '' || !version_compare($version, $required, $operator)) {
                return false;
            }
        }
        return true;
    }

    private function matchesNumericRange(int $value, string $range): bool
    {
        foreach (preg_split('/\s+/', trim($range)) ?: [] as $constraint) {
            if ($constraint === '') {
                continue;
            }
            if (!preg_match('/^(>=|<=|>|<|=)?(\d+)$/', $constraint, $m)) {
                throw new RuntimeException('Некорректный диапазон схемы БД в manifest.json: ' . $range);
            }
            $operator = $m[1] !== '' ? $m[1] : '=';
            $required = (int)$m[2];
            $ok = match ($operator) {
                '>=' => $value >= $required,
                '<=' => $value <= $required,
                '>' => $value > $required,
                '<' => $value < $required,
                '=' => $value === $required,
                default => false,
            };
            if (!$ok) {
                return false;
            }
        }
        return true;
    }

    private function validateZipEntries(ZipArchive $zip): void
    {
        if ($zip->numFiles > self::MAX_ENTRIES) {
            throw new RuntimeException('Пакет содержит слишком много файлов.');
        }
        $total = 0;
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $total += (int)($zip->statIndex($i)['size'] ?? 0);
            if ($total > self::MAX_UNPACKED) {
                throw new RuntimeException('Распакованный размер пакета превышает допустимый.');
            }
            $name = str_replace('\\', '/', (string)$zip->getNameIndex($i));
            if ($name === '' || str_starts_with($name, '/') || preg_match('#(^|/)\.\.(/|$)#', $name)) {
                throw new RuntimeException('Пакет содержит небезопасный путь: ' . $name);
            }
        }
    }

    private function assertTargetAllowed(string $relative): void
    {
        $relative = ltrim(str_replace('\\', '/', $relative), '/');
        $lower = strtolower($relative);
        if (in_array($lower, self::FORBIDDEN_TARGETS, true) || str_starts_with($lower, 'storage/')) {
            throw new RuntimeException('Пакет пытается изменить защищённый файл: ' . $relative);
        }
    }

    private function applyMigration(string $stageDir, string $relative): void
    {
        $relative = ltrim(str_replace('\\', '/', $relative), '/');
        if (preg_match('#(^|/)\.\.(/|$)#', $relative)) {
            throw new RuntimeException('Некорректный путь миграции.');
        }
        $path = $stageDir . '/' . $relative;
        if (!is_file($path) || !str_ends_with(strtolower($path), '.sql')) {
            throw new RuntimeException('Миграция не найдена: ' . $relative);
        }
        $migrationName = pathinfo($path, PATHINFO_FILENAME);
        $table = Database::table('app_migrations');
        $pdo = Database::connection();
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM `{$table}` WHERE `migration`=?");
        $stmt->execute([$migrationName]);
        if ((int)$stmt->fetchColumn() > 0) {
            return;
        }
        $sql = (string)file_get_contents($path);
        $sql = str_replace('{{prefix}}', AppConfig::prefix(), $sql);
        $pdo->exec($sql);
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`migration`,`applied_at`) VALUES (?,NOW())");
        $stmt->execute([$migrationName]);
    }

    private function removeTree(string $dir): void
    {
        if (!is_dir($dir)) {
            return;
        }
        $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS), \RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($it as $file) {
            $file->isDir() ? @rmdir($file->getPathname()) : @unlink($file->getPathname());
        }
        @rmdir($dir);
    }
}
