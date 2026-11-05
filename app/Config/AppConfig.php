<?php
declare(strict_types=1);

namespace CalcV2\Config;

use CalcV2\Bootstrap;
use RuntimeException;

final class AppConfig
{
    private static ?array $local = null;
    private static ?array $version = null;

    public static function isInstalled(): bool
    {
        return is_file(Bootstrap::root() . '/storage/installed.lock')
            && is_file(Bootstrap::root() . '/app/config/local.php');
    }

    public static function local(): array
    {
        if (self::$local !== null) {
            return self::$local;
        }
        $path = Bootstrap::root() . '/app/config/local.php';
        if (!is_file($path)) {
            throw new RuntimeException('Файл локальной конфигурации не найден.');
        }
        $config = require $path;
        if (!is_array($config)) {
            throw new RuntimeException('Некорректный app/config/local.php.');
        }
        return self::$local = $config;
    }

    public static function version(): array
    {
        if (self::$version !== null) {
            return self::$version;
        }
        $raw = file_get_contents(Bootstrap::root() . '/version.json');
        $data = json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
        return self::$version = $data;
    }

    public static function prefix(): string
    {
        return (string)(self::local()['db']['prefix'] ?? 'calc_');
    }
}
