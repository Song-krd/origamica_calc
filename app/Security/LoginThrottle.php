<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;
use CalcV2\Database;
use RuntimeException;

/**
 * Limits password guessing per login form and client address.
 *
 * After MAX_FAILURES wrong passwords within WINDOW_SECONDS the address is locked
 * for LOCK_SECONDS. A successful login clears the counter. All timestamps are
 * produced by PHP (not SQL NOW()), so a database in another time zone can't
 * shorten or extend the lock.
 */
final class LoginThrottle
{
    public const MAX_FAILURES = 5;
    public const WINDOW_SECONDS = 900;
    public const LOCK_SECONDS = 900;

    /** Throws LoginLockedException while the address is locked for this form. */
    public static function assertAllowed(string $scope): void
    {
        $row = self::row($scope);
        if (!$row || empty($row['locked_until'])) {
            return;
        }
        $until = strtotime((string)$row['locked_until']);
        if ($until !== false && $until > time()) {
            AuditLog::write('system', 'login_blocked', ['scope' => $scope]);
            throw new LoginLockedException($until - time());
        }
    }

    public static function registerFailure(string $scope): void
    {
        $pdo = Database::connection();
        $table = Database::table('login_attempts');
        $now = time();
        $row = self::row($scope);
        $windowStart = $row ? strtotime((string)$row['first_failed_at']) : false;
        $expired = !$row || $windowStart === false || $windowStart < $now - self::WINDOW_SECONDS
            || (!empty($row['locked_until']) && strtotime((string)$row['locked_until']) <= $now);
        $failures = $expired ? 1 : (int)$row['failures'] + 1;
        $first = $expired ? date('Y-m-d H:i:s', $now) : (string)$row['first_failed_at'];
        $lockedUntil = $failures >= self::MAX_FAILURES ? date('Y-m-d H:i:s', $now + self::LOCK_SECONDS) : null;

        if ($row) {
            $stmt = $pdo->prepare("UPDATE `{$table}` SET `failures`=?, `first_failed_at`=?, `locked_until`=? WHERE `id`=?");
            $stmt->execute([$failures, $first, $lockedUntil, (int)$row['id']]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO `{$table}` (`scope`,`ip_hash`,`failures`,`first_failed_at`,`locked_until`) VALUES (?,?,?,?,?)");
            $stmt->execute([$scope, self::ipHash(), $failures, $first, $lockedUntil]);
        }
        if ($lockedUntil !== null) {
            AuditLog::write('system', 'login_locked', ['scope' => $scope, 'minutes' => (int)ceil(self::LOCK_SECONDS / 60)]);
        }
    }

    public static function clear(string $scope): void
    {
        $table = Database::table('login_attempts');
        $stmt = Database::connection()->prepare("DELETE FROM `{$table}` WHERE `scope`=? AND `ip_hash`=?");
        $stmt->execute([$scope, self::ipHash()]);
    }

    private static function row(string $scope): ?array
    {
        $table = Database::table('login_attempts');
        $stmt = Database::connection()->prepare("SELECT `id`,`failures`,`first_failed_at`,`locked_until` FROM `{$table}` WHERE `scope`=? AND `ip_hash`=? LIMIT 1");
        $stmt->execute([$scope, self::ipHash()]);
        $row = $stmt->fetch();
        return is_array($row) ? $row : null;
    }

    /** The address itself is not stored, only a salted hash of it. */
    private static function ipHash(): string
    {
        $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
        return hash('sha256', 'calc-v2-login|' . $ip);
    }
}
