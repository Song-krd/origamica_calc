<?php
declare(strict_types=1);

namespace CalcV2\Http;

/**
 * Заголовки безопасности для страниц и API. CSP здесь намеренно нет: в index.php
 * есть инлайн-скрипты и стили, строгая политика потребует отдельной доработки.
 */
final class SecurityHeaders
{
    public static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
            || (string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    }

    public static function send(): void
    {
        if (PHP_SAPI === 'cli' || headers_sent()) {
            return;
        }
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: DENY');
        header("Content-Security-Policy: frame-ancestors 'none'");
        header('Referrer-Policy: same-origin');
        header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
        if (self::isHttps()) {
            header('Strict-Transport-Security: max-age=15552000');
        }
    }
}
