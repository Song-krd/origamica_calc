<?php
declare(strict_types=1);

namespace CalcV2;

use CalcV2\Config\AppConfig;
use PDO;
use RuntimeException;

final class Database
{
    private static ?PDO $pdo = null;

    public static function connection(): PDO
    {
        if (self::$pdo !== null) {
            return self::$pdo;
        }
        $db = AppConfig::local()['db'] ?? [];
        $host = (string)($db['host'] ?? 'localhost');
        $port = (int)($db['port'] ?? 3306);
        $name = (string)($db['name'] ?? '');
        $user = (string)($db['user'] ?? '');
        $pass = (string)($db['password'] ?? '');
        if ($name === '') {
            throw new RuntimeException('Не задано имя базы данных.');
        }
        $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
        self::$pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        return self::$pdo;
    }

    /**
     * Выполняет $work в транзакции: commit при успехе, rollBack и повтор исключения при ошибке.
     *
     * @template T
     * @param callable(PDO):T $work
     * @return T
     */
    public static function transaction(callable $work): mixed
    {
        $pdo = self::connection();
        $pdo->beginTransaction();
        try {
            $result = $work($pdo);
            $pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function table(string $name): string
    {
        if (!preg_match('/^[a-z0-9_]+$/i', $name)) {
            throw new RuntimeException('Некорректное имя таблицы.');
        }
        return AppConfig::prefix() . $name;
    }
}
