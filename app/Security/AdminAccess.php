<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;
use CalcV2\Database;

final class AdminAccess
{
    private const REMEMBER_COOKIE = 'CALCV2ADMIN';
    private const REMEMBER_DAYS = 30;

    public static function status(): array
    {
        self::restoreRememberedLogin();
        self::expireIfNeeded();
        $authenticated = self::isAdminAuthenticated();
        $mode = $authenticated ? self::viewMode() : 'manager';
        return [
            'mode' => $mode,
            'is_admin' => $mode === 'admin',
            'admin_authenticated' => $authenticated,
        ];
    }

    public static function isAdmin(): bool
    {
        return self::isAdminAuthenticated() && self::viewMode() === 'admin';
    }

    public static function isAdminAuthenticated(): bool
    {
        if (($_SESSION['calc_v2_admin'] ?? false) !== true) {
            self::restoreRememberedLogin();
        }
        self::expireIfNeeded();
        return ($_SESSION['calc_v2_admin'] ?? false) === true;
    }

    public static function setViewMode(string $mode): void
    {
        if (!self::isAdminAuthenticated()) {
            throw new \RuntimeException('Требуется вход администратора.');
        }
        if (!in_array($mode, ['manager', 'admin'], true)) {
            throw new \RuntimeException('Некорректный режим.');
        }
        $_SESSION['calc_v2_view_mode'] = $mode;
        $_SESSION['calc_v2_admin_last'] = time();
        AuditLog::write('admin', 'mode_switched', ['mode' => $mode]);
    }

    private static function viewMode(): string
    {
        return (($_SESSION['calc_v2_view_mode'] ?? 'admin') === 'manager') ? 'manager' : 'admin';
    }

    public static function login(string $password, bool $remember = false): bool
    {
        $pdo = Database::connection();
        $table = Database::table('system_settings');
        $stmt = $pdo->prepare("SELECT `value_text` FROM `{$table}` WHERE `key_name` = 'admin_password_hash' LIMIT 1");
        $stmt->execute();
        $hash = (string)($stmt->fetchColumn() ?: '');
        LoginThrottle::assertAllowed('admin');
        if ($hash === '' || !password_verify($password, $hash)) {
            AuditLog::write('manager', 'admin_login_failed');
            LoginThrottle::registerFailure('admin');
            return false;
        }
        LoginThrottle::clear('admin');

        session_regenerate_id(true);
        self::activateSession();
        if ($remember) {
            self::issueRememberToken();
        } else {
            self::revokeRememberToken();
        }
        AuditLog::write('admin', 'admin_login', ['remember' => $remember]);
        return true;
    }

    public static function logout(): void
    {
        if (self::isAdminAuthenticated()) {
            AuditLog::write('admin', 'admin_logout');
        }
        self::revokeRememberToken();
        unset($_SESSION['calc_v2_admin'], $_SESSION['calc_v2_admin_last'], $_SESSION['calc_v2_remember_selector'], $_SESSION['calc_v2_view_mode']);
        session_regenerate_id(true);
    }

    public static function revokeAllRememberTokens(): void
    {
        try {
            $table = Database::table('admin_remember_tokens');
            Database::connection()->exec("DELETE FROM `{$table}`");
        } catch (\Throwable) {
        }
        self::clearRememberCookie();
        unset($_SESSION['calc_v2_remember_selector']);
    }

    public static function touch(): void
    {
        if (self::isAdminAuthenticated()) {
            $_SESSION['calc_v2_admin_last'] = time();
        }
    }

    public static function requireAdmin(): void
    {
        if (!self::isAdminAuthenticated()) {
            throw new \RuntimeException('Требуется вход администратора.');
        }
        self::touch();
    }

    private static function activateSession(): void
    {
        $_SESSION['calc_v2_admin'] = true;
        $_SESSION['calc_v2_admin_last'] = time();
        $_SESSION['calc_v2_view_mode'] = 'admin';
    }

    private static function issueRememberToken(): void
    {
        self::revokeRememberToken();
        $selector = bin2hex(random_bytes(12));
        $validator = bin2hex(random_bytes(32));
        $hash = hash('sha256', $validator);
        $expires = time() + self::REMEMBER_DAYS * 86400;
        $table = Database::table('admin_remember_tokens');
        $stmt = Database::connection()->prepare("INSERT INTO `{$table}` (`selector`,`validator_hash`,`expires_at`,`created_at`,`last_used_at`) VALUES (?,?,FROM_UNIXTIME(?),NOW(),NOW())");
        $stmt->execute([$selector, $hash, $expires]);
        $_SESSION['calc_v2_remember_selector'] = $selector;
        self::setRememberCookie($selector . ':' . $validator, $expires);
    }

    private static function restoreRememberedLogin(): void
    {
        if (($_SESSION['calc_v2_admin'] ?? false) === true) {
            return;
        }
        $raw = (string)($_COOKIE[self::REMEMBER_COOKIE] ?? '');
        if ($raw === '' || !str_contains($raw, ':')) {
            return;
        }
        [$selector, $validator] = array_pad(explode(':', $raw, 2), 2, '');
        if (!preg_match('/^[a-f0-9]{24}$/', $selector) || !preg_match('/^[a-f0-9]{64}$/', $validator)) {
            self::clearRememberCookie();
            return;
        }
        try {
            $table = Database::table('admin_remember_tokens');
            $stmt = Database::connection()->prepare("SELECT `validator_hash`, UNIX_TIMESTAMP(`expires_at`) AS `expires_ts` FROM `{$table}` WHERE `selector`=? LIMIT 1");
            $stmt->execute([$selector]);
            $row = $stmt->fetch();
            if (!$row || (int)$row['expires_ts'] < time() || !hash_equals((string)$row['validator_hash'], hash('sha256', $validator))) {
                self::deleteSelector($selector);
                self::clearRememberCookie();
                return;
            }

            session_regenerate_id(true);
            self::activateSession();
            $_SESSION['calc_v2_remember_selector'] = $selector;
            $stmt = Database::connection()->prepare("UPDATE `{$table}` SET `last_used_at`=NOW() WHERE `selector`=?");
            $stmt->execute([$selector]);
            AuditLog::write('admin', 'admin_login_remembered');
        } catch (\Throwable) {
            self::clearRememberCookie();
        }
    }

    private static function revokeRememberToken(): void
    {
        $selector = (string)($_SESSION['calc_v2_remember_selector'] ?? '');
        if ($selector === '') {
            $raw = (string)($_COOKIE[self::REMEMBER_COOKIE] ?? '');
            if (str_contains($raw, ':')) {
                $selector = explode(':', $raw, 2)[0];
            }
        }
        if (preg_match('/^[a-f0-9]{24}$/', $selector)) {
            self::deleteSelector($selector);
        }
        self::clearRememberCookie();
        unset($_SESSION['calc_v2_remember_selector']);
    }

    private static function deleteSelector(string $selector): void
    {
        try {
            $table = Database::table('admin_remember_tokens');
            $stmt = Database::connection()->prepare("DELETE FROM `{$table}` WHERE `selector`=?");
            $stmt->execute([$selector]);
        } catch (\Throwable) {
        }
    }

    private static function setRememberCookie(string $value, int $expires): void
    {
        setcookie(self::REMEMBER_COOKIE, $value, [
            'expires' => $expires,
            'path' => self::cookiePath(),
            'secure' => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        $_COOKIE[self::REMEMBER_COOKIE] = $value;
    }

    private static function clearRememberCookie(): void
    {
        setcookie(self::REMEMBER_COOKIE, '', [
            'expires' => time() - 3600,
            'path' => self::cookiePath(),
            'secure' => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        unset($_COOKIE[self::REMEMBER_COOKIE]);
    }

    private static function cookiePath(): string
    {
        $script = str_replace('\\', '/', (string)($_SERVER['SCRIPT_NAME'] ?? '/'));
        $dir = rtrim(dirname($script), '/.');
        return $dir === '' ? '/' : $dir . '/';
    }

    private static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
            || (string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    }

    private static function expireIfNeeded(): void
    {
        if (($_SESSION['calc_v2_admin'] ?? false) !== true) {
            return;
        }
        // A valid remember-token deliberately keeps admin mode available across browser sessions.
        if (!empty($_SESSION['calc_v2_remember_selector'])) {
            return;
        }
        $last = (int)($_SESSION['calc_v2_admin_last'] ?? 0);
        $hours = 8;
        try {
            $pdo = Database::connection();
            $table = Database::table('system_settings');
            $stmt = $pdo->prepare("SELECT `value_text` FROM `{$table}` WHERE `key_name` = 'admin_session_hours' LIMIT 1");
            $stmt->execute();
            $hours = max(1, (int)($stmt->fetchColumn() ?: 8));
        } catch (\Throwable) {
        }
        if ($last > 0 && time() - $last > $hours * 3600) {
            unset($_SESSION['calc_v2_admin'], $_SESSION['calc_v2_admin_last'], $_SESSION['calc_v2_view_mode']);
        }
    }
}
