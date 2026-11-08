<?php
declare(strict_types=1);

namespace CalcV2;

use CalcV2\Security\Auth;

final class AuditLog
{
    public static function write(string $actor, string $action, array $details = []): void
    {
        try {
            $details['client'] = AuditClient::capture($_SERVER);
            $pdo = Database::connection();
            $table = Database::table('audit_log');
            $json = json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
            $userId = Auth::userId();
            try {
                $stmt = $pdo->prepare("INSERT INTO `{$table}` (`actor`, `user_id`, `action`, `details_json`, `created_at`) VALUES (?, ?, ?, ?, NOW())");
                $stmt->execute([$actor, $userId, $action, $json]);
            } catch (\PDOException) {
                // До миграции 0008 (во время обновления) столбца user_id ещё нет.
                $stmt = $pdo->prepare("INSERT INTO `{$table}` (`actor`, `action`, `details_json`, `created_at`) VALUES (?, ?, ?, NOW())");
                $stmt->execute([$actor, $action, $json]);
            }
        } catch (\Throwable) {
            // Аудит не должен ломать пользовательскую операцию.
        }
    }
}
