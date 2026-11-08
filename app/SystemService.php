<?php
declare(strict_types=1);

namespace CalcV2;

use CalcV2\Backup\BackupService;
use CalcV2\Backup\OffsiteBackup;
use CalcV2\Calculation\HistoryService;
use CalcV2\Config\AppConfig;
use CalcV2\Configuration\ConfigRepository;
use RuntimeException;

final class SystemService
{
    /** Сколько самых новых резервных копий автоочистка не трогает никогда. */
    public const BACKUP_KEEP_LATEST = 3;

    public function status(): array
    {
        $active = (new ConfigRepository())->activeVersion();
        $version = AppConfig::version();
        return [
            'app' => [
                'name' => $version['name'] ?? 'Калькулятор V2',
                'version' => $version['version'] ?? 'unknown',
                'schema_version' => $version['schema_version'] ?? null,
                'channel' => $version['channel'] ?? null,
            ],
            'config_version' => $active ? (int)$active['version_no'] : null,
            'config_published_at' => $active && !empty($active['published_at']) ? (string)$active['published_at'] : null,
            'installed' => AppConfig::isInstalled(),
            'branding' => $this->branding(),
        ];
    }

    public function branding(): array
    {
        return [
            'title' => $this->setting('branding_title', 'Калькулятор V2'),
            'subtitle' => $this->setting('branding_subtitle', 'отдельный проект'),
            'theme' => $this->normalizeChoice($this->setting('branding_theme', 'light'), ['light','dark','system'], 'light'),
            'accent' => $this->normalizeChoice($this->setting('branding_accent', 'blue'), ['blue','emerald','violet','orange','red'], 'blue'),
            'favicon' => $this->setting('branding_favicon_data', ''),
        ];
    }

    public function retentionSettings(): array
    {
        return [
            'history_days' => max(0, (int)$this->setting('retention_history_days', '0')),
            'backup_days' => max(0, (int)$this->setting('retention_backup_days', '0')),
            'backup_keep' => self::BACKUP_KEEP_LATEST,
        ];
    }

    public function saveRetention(int $historyDays, int $backupDays): array
    {
        foreach ([$historyDays, $backupDays] as $days) {
            if ($days < 0 || $days > 3650) {
                throw new RuntimeException('Срок хранения — от 0 до 3650 дней. 0 отключает автоматическое удаление.');
            }
        }
        $this->setSetting('retention_history_days', (string)$historyDays);
        $this->setSetting('retention_backup_days', (string)$backupDays);
        $this->setSetting('retention_last_run', '0');
        AuditLog::write('admin', 'retention_settings_changed', ['history_days' => $historyDays, 'backup_days' => $backupDays]);
        return $this->retentionSettings();
    }

    /**
     * Автоматическая очистка истории и резервных копий по сроку из настроек.
     * Запускается по ходу работы сайта, не чаще раза в час, и не должна ломать запрос.
     */
    public function applyRetention(): void
    {
        try {
            $settings = $this->retentionSettings();
            if ($settings['history_days'] < 1 && $settings['backup_days'] < 1) return;
            $last = (int)$this->setting('retention_last_run', '0');
            if ($last > time() - 3600) return;
            $this->setSetting('retention_last_run', (string)time());
            $history = $settings['history_days'] > 0 ? (new HistoryService())->clear($settings['history_days']) : 0;
            $backups = $settings['backup_days'] > 0 ? (new BackupService())->prune($settings['backup_days'], self::BACKUP_KEEP_LATEST) : 0;
            if ($history > 0 || $backups > 0) {
                AuditLog::write('system', 'retention_cleanup', ['history_deleted' => $history, 'backups_deleted' => $backups]);
            }
        } catch (\Throwable $e) {
            error_log('[Calculator V2] retention: ' . $e->getMessage());
        }
    }

    public function saveBranding(string $title, string $subtitle, string $theme, string $accent): array
    {
        $title = trim($title);
        $subtitle = trim($subtitle);
        if ($title === '' || mb_strlen($title) > 120) {
            throw new RuntimeException('Заголовок должен содержать от 1 до 120 символов.');
        }
        if (mb_strlen($subtitle) > 160) {
            throw new RuntimeException('Подзаголовок слишком длинный.');
        }
        $theme = $this->normalizeChoice($theme, ['light','dark','system'], 'light');
        $accent = $this->normalizeChoice($accent, ['blue','emerald','violet','orange','red'], 'blue');
        $this->setSetting('branding_title', $title);
        $this->setSetting('branding_subtitle', $subtitle);
        $this->setSetting('branding_theme', $theme);
        $this->setSetting('branding_accent', $accent);
        AuditLog::write('admin', 'branding_changed', ['theme' => $theme, 'accent' => $accent]);
        return $this->branding();
    }

    public function saveFavicon(array $file): array
    {
        $error = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Не удалось загрузить favicon.');
        }
        $size = (int)($file['size'] ?? 0);
        if ($size < 1 || $size > 512 * 1024) {
            throw new RuntimeException('Favicon должен быть меньше 512 КБ.');
        }
        $tmp = (string)($file['tmp_name'] ?? '');
        $bytes = is_file($tmp) ? file_get_contents($tmp) : false;
        if ($bytes === false) {
            throw new RuntimeException('Не удалось прочитать favicon.');
        }
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes) ?: '';
        $allowed = ['image/png','image/jpeg','image/x-icon','image/vnd.microsoft.icon'];
        if (!in_array($mime, $allowed, true)) {
            throw new RuntimeException('Поддерживаются PNG, JPG и ICO.');
        }
        $data = 'data:' . $mime . ';base64,' . base64_encode($bytes);
        $this->setSetting('branding_favicon_data', $data);
        AuditLog::write('admin', 'favicon_changed', ['mime' => $mime, 'size' => $size]);
        return $this->branding();
    }

    public function removeFavicon(): array
    {
        $this->setSetting('branding_favicon_data', '');
        AuditLog::write('admin', 'favicon_removed');
        return $this->branding();
    }

    /**
     * Шапка и подвал печатной формы предложения: организация, реквизиты и контакты,
     * примечание (срок действия, условия) и логотип. Это оформление документа для клиента,
     * на цены не влияет.
     *
     * @return array{company:string,details:string,footer:string,logo:string}
     */
    public function printSettings(): array
    {
        return [
            'company' => $this->setting('print_company', ''),
            'details' => $this->setting('print_details', ''),
            'footer' => $this->setting('print_footer', ''),
            'logo' => $this->setting('print_logo_data', ''),
        ];
    }

    public function savePrintSettings(string $company, string $details, string $footer): array
    {
        $company = self::plainText($company, false);
        $details = self::plainText($details, true);
        $footer = self::plainText($footer, true);
        if (mb_strlen($company) > 160) {
            throw new RuntimeException('Название организации — не длиннее 160 символов.');
        }
        if (mb_strlen($details) > 1000 || mb_strlen($footer) > 1000) {
            throw new RuntimeException('Реквизиты и примечание — не длиннее 1000 символов каждое.');
        }
        $this->setSetting('print_company', $company);
        $this->setSetting('print_details', $details);
        $this->setSetting('print_footer', $footer);
        AuditLog::write('admin', 'print_settings_changed');
        return $this->printSettings();
    }

    public function savePrintLogo(array $file): array
    {
        $error = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Не удалось загрузить логотип.');
        }
        $size = (int)($file['size'] ?? 0);
        if ($size < 1 || $size > 512 * 1024) {
            throw new RuntimeException('Логотип должен быть меньше 512 КБ.');
        }
        $tmp = (string)($file['tmp_name'] ?? '');
        $bytes = is_file($tmp) ? file_get_contents($tmp) : false;
        if ($bytes === false) {
            throw new RuntimeException('Не удалось прочитать логотип.');
        }
        // SVG не принимается: картинка вставляется в документ как есть.
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes) ?: '';
        if (!in_array($mime, ['image/png', 'image/jpeg', 'image/webp'], true)) {
            throw new RuntimeException('Логотип: поддерживаются PNG, JPG и WebP.');
        }
        $this->setSetting('print_logo_data', 'data:' . $mime . ';base64,' . base64_encode($bytes));
        AuditLog::write('admin', 'print_logo_changed', ['mime' => $mime, 'size' => $size]);
        return $this->printSettings();
    }

    public function removePrintLogo(): array
    {
        $this->setSetting('print_logo_data', '');
        AuditLog::write('admin', 'print_logo_removed');
        return $this->printSettings();
    }

    /** Текст без управляющих символов; переводы строк сохраняются только в многострочных полях. */
    private static function plainText(string $value, bool $multiline): string
    {
        $value = str_replace(["\r\n", "\r"], "\n", $value);
        $value = (string)preg_replace($multiline ? '/[^\P{C}\n]+/u' : '/[\p{C}]+/u', ' ', $value);
        if ($multiline) {
            $lines = array_map(static fn(string $l): string => trim((string)preg_replace('/[ \t]+/u', ' ', $l)), explode("\n", $value));
            return trim((string)preg_replace("/\n{3,}/", "\n\n", implode("\n", $lines)));
        }
        return trim((string)preg_replace('/\s+/u', ' ', $value));
    }

    public function diagnostics(): array
    {
        $checks = [];
        $addCheck = static function (string $key, string $label, string $status, string $value = '', string $hint = '') use (&$checks): void {
            $checks[] = ['key' => $key,'label' => $label,'status' => $status,'value' => $value,'hint' => $hint];
        };

        $version = AppConfig::version();
        $repo = new ConfigRepository();
        $active = $repo->activeVersion();
        $draft = $repo->draftVersion();
        $root = Bootstrap::root();
        $pdo = Database::connection();
        $local = AppConfig::local();
        $db = $local['db'] ?? [];

        $dbVersion = '';
        try { $dbVersion = (string)$pdo->query('SELECT VERSION()')->fetchColumn(); } catch (\Throwable) {}
        $dbSize = null;
        try {
            $stmt = $pdo->prepare('SELECT COALESCE(SUM(DATA_LENGTH + INDEX_LENGTH),0) FROM information_schema.TABLES WHERE TABLE_SCHEMA=? AND TABLE_NAME LIKE ?');
            $stmt->execute([(string)($db['name'] ?? ''), AppConfig::prefix() . '%']);
            $dbSize = (int)$stmt->fetchColumn();
        } catch (\Throwable) {}

        $migrationCount = 0;
        $lastMigration = null;
        try {
            $table = Database::table('app_migrations');
            $migrationCount = (int)$pdo->query("SELECT COUNT(*) FROM `{$table}`")->fetchColumn();
            $lastMigration = $pdo->query("SELECT `migration`,`applied_at` FROM `{$table}` ORDER BY `id` DESC LIMIT 1")->fetch() ?: null;
        } catch (\Throwable) {}

        $lastRelease = null;
        try {
            $table = Database::table('app_releases');
            $lastRelease = $pdo->query("SELECT `version`,`schema_version`,`status`,`installed_at` FROM `{$table}` ORDER BY `id` DESC LIMIT 1")->fetch() ?: null;
        } catch (\Throwable) {}

        $storage = [];
        foreach (['storage','storage/backups','storage/updates','storage/tmp'] as $relative) {
            $path = $root . '/' . $relative;
            $exists = is_dir($path);
            $writable = $exists && is_writable($path);
            $size = $exists ? $this->directorySize($path) : 0;
            $storage[$relative] = ['exists' => $exists,'writable' => $writable,'size_bytes' => $size];
            $addCheck('path_' . str_replace(['/','-'], '_', $relative), $relative, ($exists && $writable) ? 'ok' : 'error', $exists ? ($writable ? 'Доступен для записи' : 'Нет прав на запись') : 'Не найден');
        }

        $requiredExtensions = ['pdo','pdo_mysql','json','mbstring','zip','fileinfo'];
        foreach ($requiredExtensions as $ext) {
            $loaded = extension_loaded($ext);
            $addCheck('ext_' . $ext, 'PHP extension: ' . $ext, $loaded ? 'ok' : 'error', $loaded ? 'Загружено' : 'Отсутствует');
        }

        $requiredFiles = ['index.php','api.php','version.json','assets/app.js','assets/ui.css','assets/theme.js','storage/installed.lock','app/config/local.php'];
        foreach ($requiredFiles as $relative) {
            $exists = is_file($root . '/' . $relative);
            $addCheck('file_' . str_replace(['/','.','-'], '_', $relative), $relative, $exists ? 'ok' : 'error', $exists ? 'На месте' : 'Отсутствует');
        }

        $https = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') || ((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        $addCheck('https', 'HTTPS', $https ? 'ok' : 'warn', $https ? 'Включён' : 'Не определён', $https ? '' : 'Если сайт доступен через HTTPS за прокси, сервер может не видеть это напрямую.');
        $addCheck('install_lock', 'Блокировка установщика', is_file($root . '/storage/installed.lock') ? 'ok' : 'error', is_file($root . '/storage/installed.lock') ? 'Активна' : 'Отсутствует');

        $backups = [];
        try { $backups = (new BackupService())->list(); } catch (\Throwable) {}
        $lastBackup = $backups[0] ?? null;
        $backupTotalBytes = array_sum(array_map(static fn($row) => (int)($row['size_bytes'] ?? 0), $backups));
        $addCheck('backup_recent', 'Последний backup', $lastBackup ? 'ok' : 'warn', $lastBackup ? (string)$lastBackup['created_at'] : 'Нет резервных копий');

        $diskFree = @disk_free_space($root);
        $diskTotal = @disk_total_space($root);
        $uploadMax = $this->iniBytes((string)ini_get('upload_max_filesize'));
        $postMax = $this->iniBytes((string)ini_get('post_max_size'));
        $memoryLimit = $this->iniBytes((string)ini_get('memory_limit'));

        $recommendations = [];
        if (!$lastBackup) $recommendations[] = ['level' => 'warn','text' => 'Нет ни одной резервной копии проекта.'];
        if ($lastBackup && strtotime((string)$lastBackup['created_at']) < time() - 7 * 86400) $recommendations[] = ['level' => 'warn','text' => 'Последняя резервная копия создана более 7 дней назад.'];
        if ($lastBackup && !OffsiteBackup::isConfigured()) $recommendations[] = ['level' => 'info','text' => 'Резервные копии хранятся на этом же сервере. Настройте выгрузку на WebDAV (ключ offsite в app/config/local.php) или скачивайте копии.'];
        if ($draft) $recommendations[] = ['level' => 'info','text' => 'Есть неопубликованная рабочая редакция конфигурации v' . (int)$draft['version_no'] . '.'];
        if ($uploadMax > 0 && $uploadMax < 20 * 1024 * 1024) $recommendations[] = ['level' => 'warn','text' => 'upload_max_filesize меньше 20 МБ — крупный backup или update ZIP может не загрузиться.'];
        foreach ($storage as $relative => $meta) if (!$meta['writable']) $recommendations[] = ['level' => 'error','text' => $relative . ' недоступен для записи.'];

        return [
            'overview' => [
                'app_version' => (string)($version['version'] ?? 'unknown'),
                'schema_version' => $version['schema_version'] ?? null,
                'config_active' => $active ? (int)$active['version_no'] : null,
                'config_draft' => $draft ? (int)$draft['version_no'] : null,
                'config_draft_created_at' => $draft['created_at'] ?? null,
                'last_release' => $lastRelease,
                'last_backup' => $lastBackup,
            ],
            'environment' => [
                'php_version' => PHP_VERSION,
                'sapi' => PHP_SAPI,
                'server_software' => (string)($_SERVER['SERVER_SOFTWARE'] ?? 'unknown'),
                'timezone' => date_default_timezone_get(),
                'memory_limit' => (string)ini_get('memory_limit'),
                'upload_max_filesize' => (string)ini_get('upload_max_filesize'),
                'post_max_size' => (string)ini_get('post_max_size'),
                'max_execution_time' => (string)ini_get('max_execution_time'),
            ],
            'database' => [
                'driver' => (string)$pdo->getAttribute(\PDO::ATTR_DRIVER_NAME),
                'server_version' => $dbVersion,
                'name' => (string)($db['name'] ?? ''),
                'prefix' => AppConfig::prefix(),
                'size_bytes' => $dbSize,
                'migration_count' => $migrationCount,
                'last_migration' => $lastMigration,
            ],
            'storage' => [
                'paths' => $storage,
                'disk_free_bytes' => is_numeric($diskFree) ? (int)$diskFree : null,
                'disk_total_bytes' => is_numeric($diskTotal) ? (int)$diskTotal : null,
                'backup_count' => count($backups),
                'backup_total_bytes' => $backupTotalBytes,
            ],
            'security' => [
                'active_users' => $this->activeUsers(),
                'admin_session_hours' => (int)$this->setting('admin_session_hours', '8'),
                'https' => $https,
                'install_lock' => is_file($root . '/storage/installed.lock'),
            ],
            'checks' => $checks,
            'recommendations' => $recommendations,
        ];
    }

    private function directorySize(string $dir): int
    {
        if (!is_dir($dir)) return 0;
        $size = 0;
        try {
            $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
            foreach ($it as $file) if ($file->isFile()) $size += (int)$file->getSize();
        } catch (\Throwable) {}
        return $size;
    }

    private function iniBytes(string $value): int
    {
        $value = trim($value);
        if ($value === '' || $value === '-1') return -1;
        $unit = strtolower(substr($value, -1));
        $number = (float)$value;
        return match ($unit) {
            'g' => (int)($number * 1024 * 1024 * 1024),
            'm' => (int)($number * 1024 * 1024),
            'k' => (int)($number * 1024),
            default => (int)$number,
        };
    }

    private function activeUsers(): ?int
    {
        try {
            return (int)Database::connection()->query('SELECT COUNT(*) FROM `' . Database::table('users') . '` WHERE `is_active`=1')->fetchColumn();
        } catch (\Throwable) {
            return null;
        }
    }

    public function audit(int $limit = 100): array
    {
        $limit = max(1, min(500, $limit));
        $table = Database::table('audit_log');
        $users = Database::table('users');
        $events = Database::connection()->query("SELECT a.`id`,a.`actor`,a.`action`,a.`details_json`,a.`created_at`,u.`name` AS `user_name` FROM `{$table}` a LEFT JOIN `{$users}` u ON u.`id`=a.`user_id` ORDER BY a.`id` DESC LIMIT {$limit}")->fetchAll();
        $deadline = microtime(true) + 2.0;
        $countries = [];
        foreach ($events as &$event) {
            $details = json_decode((string)$event['details_json'], true);
            $event['client'] = is_array($details['client'] ?? null) ? $details['client'] : null;
            $ip = $event['client']['ip'] ?? null;
            if (is_string($ip) && ($event['client']['network'] ?? '') === 'public') {
                if (!array_key_exists($ip, $countries)) $countries[$ip] = AuditGeoIp::country($ip, $deadline);
                $event['client']['country_code'] = $countries[$ip];
            }
        }
        unset($event);
        return $events;
    }

    private function setting(string $key, string $default = ''): string
    {
        $table = Database::table('system_settings');
        $stmt = Database::connection()->prepare("SELECT `value_text` FROM `{$table}` WHERE `key_name`=? LIMIT 1");
        $stmt->execute([$key]);
        $value = $stmt->fetchColumn();
        return $value === false ? $default : (string)$value;
    }

    private function setSetting(string $key, string $value): void
    {
        $table = Database::table('system_settings');
        $stmt = Database::connection()->prepare("INSERT INTO `{$table}` (`key_name`,`value_text`,`updated_at`) VALUES (?,?,NOW()) ON DUPLICATE KEY UPDATE `value_text`=VALUES(`value_text`),`updated_at`=NOW()");
        $stmt->execute([$key, $value]);
    }

    private function normalizeChoice(string $value, array $allowed, string $default): string
    {
        return in_array($value, $allowed, true) ? $value : $default;
    }
}
