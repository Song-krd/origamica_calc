<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;

/**
 * Права администратора. Администратор — пользователь с ролью admin; он может временно
 * смотреть интерфейс как менеджер (режим хранится в сессии). Проверка выполняется на сервере.
 */
final class AdminAccess
{
    public static function status(): array
    {
        $user = Auth::user();
        $authenticated = Auth::isAdminUser();
        $mode = $authenticated ? self::viewMode() : 'manager';
        return [
            'mode' => $mode,
            'is_admin' => $mode === 'admin',
            'admin_authenticated' => $authenticated,
            'user' => $user,
        ];
    }

    /** Администратор в режиме администратора: видит себестоимость и настройки. */
    public static function isAdmin(): bool
    {
        return Auth::isAdminUser() && self::viewMode() === 'admin';
    }

    /** Пользователь с ролью admin, независимо от выбранного режима просмотра. */
    public static function isAdminAuthenticated(): bool
    {
        return Auth::isAdminUser();
    }

    public static function setViewMode(string $mode): void
    {
        if (!Auth::isAdminUser()) {
            throw new \RuntimeException('Требуется вход администратора.');
        }
        if (!in_array($mode, ['manager', 'admin'], true)) {
            throw new \RuntimeException('Некорректный режим.');
        }
        $_SESSION['calc_v2_view_mode'] = $mode;
        AuditLog::write('admin', 'mode_switched', ['mode' => $mode]);
    }

    public static function requireAdmin(): void
    {
        if (!Auth::isAdminUser()) {
            throw new \RuntimeException('Требуется вход администратора.');
        }
    }

    public static function logout(): void
    {
        Auth::logout();
    }

    private static function viewMode(): string
    {
        return (($_SESSION['calc_v2_view_mode'] ?? 'admin') === 'manager') ? 'manager' : 'admin';
    }
}
