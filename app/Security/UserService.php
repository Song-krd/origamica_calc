<?php
declare(strict_types=1);

namespace CalcV2\Security;

use CalcV2\AuditLog;
use CalcV2\Database;
use RuntimeException;

/** Учётные записи сотрудников: список, создание, изменение (только администратор). */
final class UserService
{
    public const ROLES = ['manager', 'admin'];

    public static function assertPassword(string $password, string $confirm): void
    {
        if (mb_strlen($password) < 8) {
            throw new RuntimeException('Пароль должен содержать минимум 8 символов.');
        }
        if (strlen($password) > 72) {
            throw new RuntimeException('Пароль слишком длинный (не больше 72 байт).');
        }
        if (!hash_equals($password, $confirm)) {
            throw new RuntimeException('Пароли не совпадают.');
        }
    }

    /** @return list<array<string,mixed>> */
    public function list(): array
    {
        $rows = Database::connection()->query('SELECT `id`,`login`,`name`,`role`,`is_active`,`created_at`,`last_login_at` FROM `' . Database::table('users') . '` ORDER BY `is_active` DESC, `name`')->fetchAll();
        return array_map(static fn(array $r) => ['id' => (int)$r['id'], 'is_active' => (bool)$r['is_active']] + $r, $rows);
    }

    /**
     * Создаёт пользователя (id = 0) или меняет имя, роль, активность и, если указан, пароль.
     * @param array<string,mixed> $input
     * @return array<string,mixed>
     */
    public function save(array $input): array
    {
        $id = (int)($input['id'] ?? 0);
        $name = trim((string)($input['name'] ?? ''));
        $role = (string)($input['role'] ?? 'manager');
        $active = filter_var($input['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN);
        $password = (string)($input['password'] ?? '');
        if ($name === '' || mb_strlen($name) > 120) {
            throw new RuntimeException('Имя должно содержать от 1 до 120 символов.');
        }
        if (!in_array($role, self::ROLES, true)) {
            throw new RuntimeException('Некорректная роль.');
        }
        if ($password !== '' || $id === 0) {
            self::assertPassword($password, (string)($input['password_confirm'] ?? ''));
        }
        $pdo = Database::connection();
        $table = Database::table('users');
        $pdo->beginTransaction();
        try {
            if ($id === 0) {
                $login = mb_strtolower(trim((string)($input['login'] ?? '')));
                if (!preg_match('/^[a-z0-9._-]{2,64}$/', $login)) {
                    throw new RuntimeException('Логин: 2–64 символа, латиница, цифры, точка, дефис, подчёркивание.');
                }
                $exists = $pdo->prepare("SELECT COUNT(*) FROM `{$table}` WHERE `login`=?");
                $exists->execute([$login]);
                if ((int)$exists->fetchColumn() > 0) {
                    throw new RuntimeException('Такой логин уже есть.');
                }
                $pdo->prepare("INSERT INTO `{$table}` (`login`,`name`,`password_hash`,`role`,`is_active`,`created_at`,`updated_at`) VALUES (?,?,?,?,?,NOW(),NOW())")
                    ->execute([$login, $name, password_hash($password, PASSWORD_DEFAULT), $role, $active ? 1 : 0]);
                $id = (int)$pdo->lastInsertId();
                $event = 'user_created';
            } else {
                $current = $pdo->prepare("SELECT `role`,`is_active` FROM `{$table}` WHERE `id`=? FOR UPDATE");
                $current->execute([$id]);
                $before = $current->fetch();
                if (!$before) {
                    throw new RuntimeException('Пользователь не найден.');
                }
                $pdo->prepare("UPDATE `{$table}` SET `name`=?,`role`=?,`is_active`=?,`updated_at`=NOW() WHERE `id`=?")
                    ->execute([$name, $role, $active ? 1 : 0, $id]);
                if ($password !== '') {
                    $pdo->prepare("UPDATE `{$table}` SET `password_hash`=? WHERE `id`=?")->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
                }
                $event = 'user_updated';
            }
            $admins = (int)$pdo->query("SELECT COUNT(*) FROM `{$table}` WHERE `role`='admin' AND `is_active`=1")->fetchColumn();
            if ($admins < 1) {
                throw new RuntimeException('Должен остаться хотя бы один активный администратор.');
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        if (!$active || $password !== '') {
            Auth::revokeUserTokens($id);
        }
        Auth::forget();
        AuditLog::write('admin', $event, ['user_id' => $id, 'role' => $role, 'active' => $active, 'password_changed' => $password !== '']);
        foreach ($this->list() as $user) {
            if ($user['id'] === $id) return $user;
        }
        throw new RuntimeException('Пользователь не найден.');
    }
}
