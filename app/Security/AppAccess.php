<?php
declare(strict_types=1);

namespace CalcV2\Security;

/**
 * Доступ к калькулятору. С 2.30.0 вход всегда личный (логин и пароль), общего пароля нет.
 * Класс оставлен как узкий фасад над Auth, чтобы api.php и index.php не зависели от деталей.
 */
final class AppAccess
{
    public static function isProtectionEnabled(): bool
    {
        return true;
    }

    public static function isAllowed(): bool
    {
        return Auth::user() !== null;
    }

    public static function login(string $login, string $password, bool $remember = false): bool
    {
        return Auth::login($login, $password, $remember);
    }

    public static function logout(): void
    {
        Auth::logout();
    }
}
