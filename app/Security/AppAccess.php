<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;
use CalcV2\Database;

final class AppAccess
{
    private const COOKIE = 'CALCV2ACCESS';
    private const REMEMBER_DAYS = 30;

    public static function isProtectionEnabled(): bool
    {
        return self::setting('site_access_enabled', '0') === '1';
    }

    public static function isAllowed(): bool
    {
        if (!self::isProtectionEnabled()) {
            return true;
        }
        if (($_SESSION['calc_v2_site_access'] ?? false) === true) {
            return true;
        }
        self::restoreRemembered();
        return ($_SESSION['calc_v2_site_access'] ?? false) === true;
    }

    public static function login(string $password, bool $remember = false): bool
    {
        $hash = self::setting('site_access_password_hash', '');
        LoginThrottle::assertAllowed('site');
        if ($hash === '' || !password_verify($password, $hash)) {
            AuditLog::write('manager', 'site_access_login_failed');
            LoginThrottle::registerFailure('site');
            return false;
        }
        LoginThrottle::clear('site');
        session_regenerate_id(true);
        $_SESSION['calc_v2_site_access'] = true;
        if ($remember) {
            self::issueRememberToken();
        } else {
            self::revokeRememberToken();
        }
        AuditLog::write('manager', 'site_access_login', ['remember' => $remember]);
        return true;
    }

    public static function grantCurrentSession(): void
    {
        $_SESSION['calc_v2_site_access'] = true;
    }

    public static function logout(): void
    {
        self::revokeRememberToken();
        unset($_SESSION['calc_v2_site_access']);
        session_regenerate_id(true);
    }

    public static function revokeAllRememberTokens(): void
    {
        try {
            $table = Database::table('site_access_tokens');
            Database::connection()->exec("DELETE FROM `{$table}`");
        } catch (\Throwable) {
        }
        self::clearCookie();
        unset($_SESSION['calc_v2_site_access_selector']);
    }

    private static function issueRememberToken(): void
    {
        self::revokeRememberToken();
        $selector = bin2hex(random_bytes(12));
        $validator = bin2hex(random_bytes(32));
        $expires = time() + self::REMEMBER_DAYS * 86400;
        $table = Database::table('site_access_tokens');
        $stmt = Database::connection()->prepare("INSERT INTO `{$table}` (`selector`,`validator_hash`,`expires_at`,`created_at`,`last_used_at`) VALUES (?,?,FROM_UNIXTIME(?),NOW(),NOW())");
        $stmt->execute([$selector, hash('sha256', $validator), $expires]);
        $_SESSION['calc_v2_site_access_selector'] = $selector;
        self::setCookie($selector . ':' . $validator, $expires);
    }

    private static function restoreRemembered(): void
    {
        $raw = (string)($_COOKIE[self::COOKIE] ?? '');
        if ($raw === '' || !str_contains($raw, ':')) {
            return;
        }
        [$selector, $validator] = array_pad(explode(':', $raw, 2), 2, '');
        if (!preg_match('/^[a-f0-9]{24}$/', $selector) || !preg_match('/^[a-f0-9]{64}$/', $validator)) {
            self::clearCookie();
            return;
        }
        try {
            $table = Database::table('site_access_tokens');
            $stmt = Database::connection()->prepare("SELECT `validator_hash`, UNIX_TIMESTAMP(`expires_at`) AS `expires_ts` FROM `{$table}` WHERE `selector`=? LIMIT 1");
            $stmt->execute([$selector]);
            $row = $stmt->fetch();
            if (!$row || (int)$row['expires_ts'] < time() || !hash_equals((string)$row['validator_hash'], hash('sha256', $validator))) {
                self::deleteSelector($selector);
                self::clearCookie();
                return;
            }
            session_regenerate_id(true);
            $_SESSION['calc_v2_site_access'] = true;
            $_SESSION['calc_v2_site_access_selector'] = $selector;
            $stmt = Database::connection()->prepare("UPDATE `{$table}` SET `last_used_at`=NOW() WHERE `selector`=?");
            $stmt->execute([$selector]);
        } catch (\Throwable) {
            self::clearCookie();
        }
    }

    private static function revokeRememberToken(): void
    {
        $selector = (string)($_SESSION['calc_v2_site_access_selector'] ?? '');
        if ($selector === '') {
            $raw = (string)($_COOKIE[self::COOKIE] ?? '');
            if (str_contains($raw, ':')) {
                $selector = explode(':', $raw, 2)[0];
            }
        }
        if (preg_match('/^[a-f0-9]{24}$/', $selector)) {
            self::deleteSelector($selector);
        }
        self::clearCookie();
        unset($_SESSION['calc_v2_site_access_selector']);
    }

    private static function deleteSelector(string $selector): void
    {
        try {
            $table = Database::table('site_access_tokens');
            $stmt = Database::connection()->prepare("DELETE FROM `{$table}` WHERE `selector`=?");
            $stmt->execute([$selector]);
        } catch (\Throwable) {
        }
    }

    private static function setting(string $key, string $default = ''): string
    {
        try {
            $table = Database::table('system_settings');
            $stmt = Database::connection()->prepare("SELECT `value_text` FROM `{$table}` WHERE `key_name`=? LIMIT 1");
            $stmt->execute([$key]);
            $value = $stmt->fetchColumn();
            return $value === false ? $default : (string)$value;
        } catch (\Throwable) {
            return $default;
        }
    }

    private static function setCookie(string $value, int $expires): void
    {
        setcookie(self::COOKIE, $value, [
            'expires' => $expires,
            'path' => self::cookiePath(),
            'secure' => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        $_COOKIE[self::COOKIE] = $value;
    }

    private static function clearCookie(): void
    {
        setcookie(self::COOKIE, '', [
            'expires' => time() - 3600,
            'path' => self::cookiePath(),
            'secure' => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        unset($_COOKIE[self::COOKIE]);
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
}
