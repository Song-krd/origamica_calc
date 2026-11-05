<?php
declare(strict_types=1);

namespace CalcV2;

final class AuditLog
{
    public static function write(string $actor, string $action, array $details = []): void
    {
        try {
            $details['client'] = AuditClient::capture($_SERVER);
            $pdo = Database::connection();
            $table = Database::table('audit_log');
            $stmt = $pdo->prepare("INSERT INTO `{$table}` (`actor`, `action`, `details_json`, `created_at`) VALUES (?, ?, ?, NOW())");
            $stmt->execute([$actor, $action, json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)]);
        } catch (\Throwable) {
            // Аудит не должен ломать пользовательскую операцию.
        }
    }
}
