<?php
declare(strict_types=1);

namespace CalcV2;

use CalcV2\Config\AppConfig;

final class Bootstrap
{
    private static bool $booted = false;

    public static function root(): string
    {
        return dirname(__DIR__);
    }

    public static function boot(bool $requireInstalled = true, bool $withSession = true): void
    {
        if (self::$booted) {
            return;
        }

        spl_autoload_register(static function (string $class): void {
            $prefix = 'CalcV2\\';
            if (!str_starts_with($class, $prefix)) {
                return;
            }
            $relative = substr($class, strlen($prefix));
            $file = self::root() . '/app/' . str_replace('\\', '/', $relative) . '.php';
            if (is_file($file)) {
                require_once $file;
            }
        });

        date_default_timezone_set('Europe/Moscow');
        \CalcV2\Http\SecurityHeaders::send();
        if ($withSession && session_status() !== PHP_SESSION_ACTIVE) {
            session_name('CALCV2SESSID');
            session_start([
                'cookie_httponly' => true,
                'cookie_secure' => \CalcV2\Http\SecurityHeaders::isHttps(),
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
