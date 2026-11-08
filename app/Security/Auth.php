<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;
use CalcV2\Database;
use CalcV2\Http\SecurityHeaders;

/**
 * Вход сотрудника по логину и паролю (с 2.30.0 вместо общего пароля доступа и пароля
 * администратора). В сессии хранится только id пользователя; роль и признак активности
 * перечитываются из БД на каждый запрос, поэтому отключение и смена роли действуют сразу.
 */
final class Auth
{
    private const COOKIE = 'CALCV2AUTH';
    private const REMEMBER_DAYS = 30;
    private const SESSION_USER = 'calc_v2_user_id';
    private const SESSION_LAST = 'calc_v2_user_last';
    private const SESSION_SELECTOR = 'calc_v2_user_selector';

    /** @var array<string,mixed>|null|false false — ещё не загружен в этом запросе */
    private static array|null|false $user = false;

    /** @return array{id:int,login:string,name:string,role:string}|null */
    public static function user(): ?array
    {
        if (self::$user !== false) {
            return self::$user;
        }
        self::$user = null;
        if (!isset($_SESSION[self::SESSION_USER])) {
            self::restoreRemembered();
        }
        $id = (int)($_SESSION[self::SESSION_USER] ?? 0);
        if ($id < 1) {
            return null;
        }
        if (empty($_SESSION[self::SESSION_SELECTOR]) && self::idleExpired()) {
            self::clearSession();
            return null;
        }
        $row = self::loadActive($id);
        if ($row === null) {
            self::clearSession();
            return null;
        }
        $_SESSION[self::SESSION_LAST] = time();
        return self::$user = $row;
    }

    public static function userId(): ?int
    {
        return self::user()['id'] ?? null;
    }

    public static function isAdminUser(): bool
    {
        return (self::user()['role'] ?? '') === 'admin';
    }

    public static function login(string $login, string $password, bool $remember = false): bool
    {
        LoginThrottle::assertAllowed('site');
        $login = mb_strtolower(trim($login));
        $row = null;
        if ($login !== '') {
            $stmt = Database::connection()->prepare('SELECT `id`,`password_hash`,`role` FROM `' . Database::table('users') . '` WHERE `login`=? AND `is_active`=1 LIMIT 1');
            $stmt->execute([$login]);
            $row = $stmt->fetch() ?: null;
        }
        // password_verify выполняется и для неизвестного логина: время ответа не выдаёт, есть ли такой пользователь.
        $hash = $row ? (string)$row['password_hash'] : '$2y$10$8gingVsiuUu.g1iR8IkDrO.5nDNAPGSgbrekYjkMhC9RFmHcMUqom';
        if (!password_verify($password, $hash) || $row === null) {
            AuditLog::write('manager', 'login_failed', ['login' => mb_substr($login, 0, 64)]);
            LoginThrottle::registerFailure('site');
            return false;
        }
        LoginThrottle::clear('site');
        $id = (int)$row['id'];
        if (password_needs_rehash($hash, PASSWORD_DEFAULT)) {
            self::updatePasswordHash($id, $password);
        }
        session_regenerate_id(true);
        self::revokeRememberToken();
        $_SESSION[self::SESSION_USER] = $id;
        $_SESSION[self::SESSION_LAST] = time();
        unset($_SESSION['calc_v2_view_mode']);
        if ($remember) {
            self::issueRememberToken($id);
        }
        Database::connection()->prepare('UPDATE `' . Database::table('users') . '` SET `last_login_at`=NOW() WHERE `id`=?')->execute([$id]);
        self::$user = false;
        AuditLog::write(self::actor((string)$row['role']), 'login', ['remember' => $remember]);
        return true;
    }

    public static function logout(): void
    {
        $user = self::user();
        if ($user !== null) {
            AuditLog::write(self::actor($user['role']), 'logout');
        }
        self::revokeRememberToken();
        self::clearSession();
        session_regenerate_id(true);
    }

    /** Смена собственного пароля: нужен текущий пароль, остальные устройства разлогиниваются. */
    public static function changeOwnPassword(string $current, string $new, string $confirm): void
    {
        $user = self::user();
        if ($user === null) {
            throw new \RuntimeException('Требуется вход.');
        }
        UserService::assertPassword($new, $confirm);
        $stmt = Database::connection()->prepare('SELECT `password_hash` FROM `' . Database::table('users') . '` WHERE `id`=?');
        $stmt->execute([$user['id']]);
        LoginThrottle::assertAllowed('site');
        if (!password_verify($current, (string)$stmt->fetchColumn())) {
            LoginThrottle::registerFailure('site');
            throw new \RuntimeException('Текущий пароль указан неверно.');
        }
        self::updatePasswordHash($user['id'], $new);
        self::revokeUserTokens($user['id']);
        AuditLog::write(self::actor($user['role']), 'password_changed');
    }

    public static function revokeUserTokens(int $userId): void
    {
        Database::connection()->prepare('DELETE FROM `' . Database::table('user_remember_tokens') . '` WHERE `user_id`=?')->execute([$userId]);
        if ($userId === (int)($_SESSION[self::SESSION_USER] ?? 0)) {
            self::clearCookie();
            unset($_SESSION[self::SESSION_SELECTOR]);
        }
    }

    /** Сторона события в журнале аудита по роли пользователя. */
    private static function actor(string $role): string
    {
        return $role === 'admin' ? 'admin' : 'manager';
    }

    /** Сброс кэша текущего запроса (после изменения пользователей). */
    public static function forget(): void
    {
        self::$user = false;
    }

    private static function updatePasswordHash(int $id, string $password): void
    {
        Database::connection()->prepare('UPDATE `' . Database::table('users') . '` SET `password_hash`=?,`updated_at`=NOW() WHERE `id`=?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
    }

    /** @return array{id:int,login:string,name:string,role:string}|null */
    private static function loadActive(int $id): ?array
    {
        try {
            $stmt = Database::connection()->prepare('SELECT `id`,`login`,`name`,`role` FROM `' . Database::table('users') . '` WHERE `id`=? AND `is_active`=1 LIMIT 1');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
        } catch (\Throwable) {
            return null;
        }
        return $row ? ['id' => (int)$row['id'], 'login' => (string)$row['login'], 'name' => (string)$row['name'], 'role' => (string)$row['role']] : null;
    }

    private static function idleExpired(): bool
    {
        $last = (int)($_SESSION[self::SESSION_LAST] ?? 0);
        $hours = 8;
        try {
            $stmt = Database::connection()->prepare('SELECT `value_text` FROM `' . Database::table('system_settings') . "` WHERE `key_name`='admin_session_hours' LIMIT 1");
            $stmt->execute();
            $hours = max(1, (int)($stmt->fetchColumn() ?: 8));
        } catch (\Throwable) {
        }
        return $last > 0 && time() - $last > $hours * 3600;
    }

    private static function clearSession(): void
    {
        unset($_SESSION[self::SESSION_USER], $_SESSION[self::SESSION_LAST], $_SESSION[self::SESSION_SELECTOR], $_SESSION['calc_v2_view_mode']);
        self::$user = null;
    }

    private static function issueRememberToken(int $userId): void
    {
        $selector = bin2hex(random_bytes(12));
        $validator = bin2hex(random_bytes(32));
        $expires = time() + self::REMEMBER_DAYS * 86400;
        $stmt = Database::connection()->prepare('INSERT INTO `' . Database::table('user_remember_tokens') . '` (`user_id`,`selector`,`validator_hash`,`expires_at`,`created_at`,`last_used_at`) VALUES (?,?,?,FROM_UNIXTIME(?),NOW(),NOW())');
        $stmt->execute([$userId, $selector, hash('sha256', $validator), $expires]);
        $_SESSION[self::SESSION_SELECTOR] = $selector;
        self::setCookie($selector . ':' . $validator, $expires);
    }

    private static function restoreRemembered(): void
    {
        $raw = (string)($_COOKIE[self::COOKIE] ?? '');
        if ($raw === '') {
            return;
        }
        [$selector, $validator] = array_pad(explode(':', $raw, 2), 2, '');
        if (!preg_match('/^[a-f0-9]{24}$/', $selector) || !preg_match('/^[a-f0-9]{64}$/', $validator)) {
            self::clearCookie();
            return;
        }
        try {
            $table = Database::table('user_remember_tokens');
            $stmt = Database::connection()->prepare("SELECT `user_id`,`validator_hash`, UNIX_TIMESTAMP(`expires_at`) AS `expires_ts` FROM `{$table}` WHERE `selector`=? LIMIT 1");
            $stmt->execute([$selector]);
            $row = $stmt->fetch();
            if (!$row || (int)$row['expires_ts'] < time() || !hash_equals((string)$row['validator_hash'], hash('sha256', $validator))) {
                self::deleteSelector($selector);
                self::clearCookie();
                return;
            }
            session_regenerate_id(true);
            $_SESSION[self::SESSION_USER] = (int)$row['user_id'];
            $_SESSION[self::SESSION_LAST] = time();
            $_SESSION[self::SESSION_SELECTOR] = $selector;
            Database::connection()->prepare("UPDATE `{$table}` SET `last_used_at`=NOW() WHERE `selector`=?")->execute([$selector]);
        } catch (\Throwable) {
            self::clearCookie();
        }
    }

    private static function revokeRememberToken(): void
    {
        $selector = (string)($_SESSION[self::SESSION_SELECTOR] ?? '');
        if ($selector === '') {
            $selector = explode(':', (string)($_COOKIE[self::COOKIE] ?? ''), 2)[0];
        }
        if (preg_match('/^[a-f0-9]{24}$/', $selector)) {
            self::deleteSelector($selector);
        }
        self::clearCookie();
        unset($_SESSION[self::SESSION_SELECTOR]);
    }

    private static function deleteSelector(string $selector): void
    {
        try {
            Database::connection()->prepare('DELETE FROM `' . Database::table('user_remember_tokens') . '` WHERE `selector`=?')->execute([$selector]);
        } catch (\Throwable) {
        }
    }

    private static function setCookie(string $value, int $expires): void
    {
        setcookie(self::COOKIE, $value, self::cookieOptions($expires));
        $_COOKIE[self::COOKIE] = $value;
    }

    private static function clearCookie(): void
    {
        if (isset($_COOKIE[self::COOKIE]) && !headers_sent()) {
            setcookie(self::COOKIE, '', self::cookieOptions(time() - 3600));
        }
        unset($_COOKIE[self::COOKIE]);
    }

    /** @return array<string,mixed> */
    private static function cookieOptions(int $expires): array
    {
        $script = str_replace('\\', '/', (string)($_SERVER['SCRIPT_NAME'] ?? '/'));
        $dir = rtrim(dirname($script), '/.');
        return [
            'expires' => $expires,
            'path' => $dir === '' ? '/' : $dir . '/',
            'secure' => SecurityHeaders::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ];
    }
}
