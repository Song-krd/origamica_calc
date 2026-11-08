<?php
declare(strict_types=1);

namespace CalcV2\Install;

use CalcV2\Config\AppConfig;
use CalcV2\Configuration\ConfigTransfer;
use PDO;
use PDOException;
use RuntimeException;

final class Installer
{
    public static function requirements(): array
    {
        $required = [
            'PHP >= 8.1' => version_compare(PHP_VERSION, '8.1.0', '>='),
            'PDO' => extension_loaded('pdo'),
            'pdo_mysql' => extension_loaded('pdo_mysql'),
            'json' => extension_loaded('json'),
            'mbstring' => extension_loaded('mbstring'),
            'zip' => class_exists('ZipArchive'),
            'storage доступен для записи' => is_dir(dirname(__DIR__, 2) . '/storage') && is_writable(dirname(__DIR__, 2) . '/storage'),
            'app доступен для записи' => is_writable(dirname(__DIR__, 2) . '/app'),
        ];
        return $required;
    }

    public static function canInstall(): bool
    {
        return !in_array(false, self::requirements(), true);
    }

    public static function install(array $input, ?array $configFile = null): void
    {
        if (!self::canInstall()) {
            throw new RuntimeException('Сервер не соответствует требованиям.');
        }

        $root = dirname(__DIR__, 2);
        self::prepareStorage($root);
        if (is_file($root . '/storage/installed.lock')) {
            throw new RuntimeException('Приложение уже установлено.');
        }

        $host = trim((string)($input['db_host'] ?? 'localhost'));
        $port = max(1, (int)($input['db_port'] ?? 3306));
        $name = trim((string)($input['db_name'] ?? ''));
        $user = trim((string)($input['db_user'] ?? ''));
        $pass = (string)($input['db_password'] ?? '');
        $prefix = trim((string)($input['db_prefix'] ?? 'calc_'));
        $adminPassword = (string)($input['admin_password'] ?? '');
        $adminPassword2 = (string)($input['admin_password_confirm'] ?? '');

        if ($name === '' || $user === '') {
            throw new RuntimeException('Укажите базу данных и пользователя БД.');
        }
        if (!preg_match('/^[a-zA-Z0-9_]+$/', $name)) {
            throw new RuntimeException('Имя базы данных содержит недопустимые символы.');
        }
        if (!preg_match('/^[a-zA-Z0-9_]{0,24}$/', $prefix)) {
            throw new RuntimeException('Некорректный префикс таблиц.');
        }
        if (strlen($adminPassword) < 8) {
            throw new RuntimeException('Пароль администратора должен содержать минимум 8 символов.');
        }
        if (!hash_equals($adminPassword, $adminPassword2)) {
            throw new RuntimeException('Пароли администратора не совпадают.');
        }

        $documents = ConfigTransfer::readUpload($configFile);
        $dsn = "mysql:host={$host};port={$port};charset=utf8mb4";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        try {
            $pdo = new PDO($dsn . ';dbname=' . $name, $user, $pass, $options);
        } catch (PDOException $e) {
            $code = (int)($e->errorInfo[1] ?? 0);
            if ($code === 1044) {
                throw new RuntimeException("Пользователь БД не имеет доступа к «{$name}». Проверьте права на эту базу или создайте её в панели сервера.", 0, $e);
            }
            if ($code !== 1049) {
                throw $e;
            }
            $pdo = new PDO($dsn, $user, $pass, $options);
            try {
                $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4");
            } catch (PDOException $createError) {
                if (!in_array((int)($createError->errorInfo[1] ?? 0), [1044, 1142], true)) {
                    throw $createError;
                }
                throw new RuntimeException("Нет прав на создание базы «{$name}». Создайте её в панели сервера и выдайте пользователю права на эту базу.", 0, $createError);
            }
            $pdo->exec("USE `{$name}`");
        }

        self::runInitialSchema($pdo, $prefix);
        self::seedInitialData($pdo, $prefix, $root, $adminPassword, $documents);
        self::writeLocalConfig($root, compact('host', 'port', 'name', 'user', 'pass', 'prefix'));

        $lock = [
            'installed_at' => date(DATE_ATOM),
            'schema_version' => (int)(AppConfig::version()['schema_version'] ?? 7),
        ];
        file_put_contents($root . '/storage/installed.lock', json_encode($lock, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }


    private static function prepareStorage(string $root): void
    {
        foreach (['storage/backups', 'storage/updates', 'storage/tmp'] as $relative) {
            $dir = $root . '/' . $relative;
            if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
                throw new RuntimeException('Не удалось создать ' . $relative . '.');
            }
            if (!is_writable($dir)) {
                throw new RuntimeException($relative . ' недоступен для записи.');
            }
        }
    }

    private static function runInitialSchema(PDO $pdo, string $prefix): void
    {
        $sql = file_get_contents(dirname(__DIR__, 2) . '/database/migrations/0001_initial.sql');
        if ($sql === false) {
            throw new RuntimeException('Не найден файл начальной миграции.');
        }
        $sql = str_replace('{{prefix}}', $prefix, $sql);
        $pdo->exec($sql);
    }

    private static function seedInitialData(PDO $pdo, string $prefix, string $root, string $adminPassword, ?array $import): void
    {
        $pdo->beginTransaction();
        try {
            $settings = $prefix . 'system_settings';
            $stmt = $pdo->prepare("INSERT INTO `{$settings}` (`key_name`,`value_text`,`updated_at`) VALUES (?,?,NOW())");
            $stmt->execute(['admin_session_hours', '8']);
            $stmt->execute(['branding_title', 'Калькулятор V2']);
            $stmt->execute(['branding_subtitle', 'отдельный проект']);
            $stmt->execute(['branding_theme', 'light']);
            $stmt->execute(['branding_accent', 'blue']);
            $stmt->execute(['branding_favicon_data', '']);

            $users = $prefix . 'users';
            $pdo->prepare("INSERT INTO `{$users}` (`login`,`name`,`password_hash`,`role`,`is_active`,`created_at`,`updated_at`) VALUES ('admin','Администратор',?,'admin',1,NOW(),NOW())")
                ->execute([password_hash($adminPassword, PASSWORD_DEFAULT)]);

            $versions = $prefix . 'config_versions';
            $stmt = $pdo->prepare("INSERT INTO `{$versions}` (`version_no`,`status`,`parent_version_id`,`note`,`created_at`,`published_at`) VALUES (1,'published',NULL,?,NOW(),NOW())");
            $stmt->execute([$import === null ? 'Начальная конфигурация' : 'Импорт опубликованной конфигурации']);
            $versionId = (int)$pdo->lastInsertId();

            $documents = $prefix . 'config_documents';
            $stmt = $pdo->prepare("INSERT INTO `{$documents}` (`version_id`,`scope`,`data_json`,`checksum`,`updated_at`) VALUES (?,?,?,?,NOW())");
            foreach (array_merge(ConfigTransfer::SCOPES, ConfigTransfer::OPTIONAL_SCOPES) as $scope) {
                $path = $root . '/database/seeds/' . $scope . '.json';
                $json = $import[$scope] ?? file_get_contents($path);
                if ($json === false) {
                    throw new RuntimeException("Не найден seed {$scope}.json");
                }
                json_decode($json, true, 512, JSON_THROW_ON_ERROR);
                $stmt->execute([$versionId, $scope, $json, hash('sha256', $json)]);
            }

            $version = json_decode((string)file_get_contents($root . '/version.json'), true, 512, JSON_THROW_ON_ERROR);
            $releases = $prefix . 'app_releases';
            $stmt = $pdo->prepare("INSERT INTO `{$releases}` (`version`,`schema_version`,`status`,`notes`,`installed_at`) VALUES (?,?, 'active', ?, NOW())");
            $stmt->execute([(string)$version['version'], (int)$version['schema_version'], 'Первичная установка']);

            $migrations = $prefix . 'app_migrations';
            $stmt = $pdo->prepare("INSERT INTO `{$migrations}` (`migration`,`applied_at`) VALUES (?,NOW())");
            foreach (['0001_initial', '0002_admin_remember_tokens', '0003_copy_templates', '0004_private_access_branding', '0005_history_login_throttle', '0006_history_comments_proposals', '0007_laser_pricing', '0008_users'] as $migration) {
                $stmt->execute([$migration]);
            }

            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    private static function writeLocalConfig(string $root, array $db): void
    {
        $dir = $root . '/app/config';
        if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new RuntimeException('Не удалось создать app/config.');
        }
        $config = [
            'db' => [
                'host' => $db['host'],
                'port' => (int)$db['port'],
                'name' => $db['name'],
                'user' => $db['user'],
                'password' => $db['pass'],
                'prefix' => $db['prefix'],
            ],
        ];
        $content = "<?php\ndeclare(strict_types=1);\n\nreturn " . var_export($config, true) . ";\n";
        $path = $dir . '/local.php';
        if (file_put_contents($path, $content, LOCK_EX) === false) {
            throw new RuntimeException('Не удалось записать app/config/local.php.');
        }
        @chmod($path, 0640);
    }
}
