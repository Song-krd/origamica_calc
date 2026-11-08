<?php
declare(strict_types=1);

namespace CalcV2;

use CalcV2\Config\AppConfig;
use CalcV2\Http\SecurityHeaders;

final class Bootstrap
{
    private static bool $booted = false;
    private static bool $autoload = false;

    public static function root(): string
    {
        return dirname(__DIR__);
    }

    /**
     * Автозагрузка классов CalcV2\… из app/. Достаточно её одной для кода без БД и сессии
     * (тесты расчётов, инструменты): require_once отдельных файлов не нужен.
     */
    public static function autoload(): void
    {
        if (self::$autoload) {
            return;
        }
        self::$autoload = true;
        spl_autoload_register(static function (string $class): void {
            $prefix = 'CalcV2\\';
            if (!str_starts_with($class, $prefix)) {
                return;
            }
            $file = self::root() . '/app/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
            if (is_file($file)) {
                require_once $file;
            }
        });
    }

    public static function boot(bool $requireInstalled = true, bool $withSession = true): void
    {
        if (self::$booted) {
            return;
        }

        self::autoload();
        date_default_timezone_set('Europe/Moscow');
        SecurityHeaders::send();
        if ($withSession && session_status() !== PHP_SESSION_ACTIVE) {
            session_name('CALCV2SESSID');
            session_start([
                'cookie_httponly' => true,
                'cookie_secure' => SecurityHeaders::isHttps(),
                'cookie_samesite' => 'Lax',
                'use_strict_mode' => true,
            ]);
        }

        if ($requireInstalled && !AppConfig::isInstalled()) {
            header('Location: install.php');
            exit;
        }

        self::$booted = true;
    }
}
