<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use CalcV2\Config\AppConfig;
use CalcV2\Database;
use PDO;
use RuntimeException;

/**
 * History of calculations a manager actually sent to a client (saved on copy).
 *
 * The server never trusts the totals the browser shows: on save it re-runs the
 * calculation with the same parameters and stores its own result. Cost details
 * (the `admin` block) are never written, so history is safe to show to managers.
 */
final class HistoryService
{
    public const MODULES = ['sheet','notepad','brochure','calendar','film','banner','other','stickers'];
    /** The same calculation copied again within this window reuses its number. */
    private const DEDUP_SECONDS = 7200;
    private const PAGE_SIZE = 50;

    public function __construct(private ?CalculationService $calculations = null)
    {
        $this->calculations ??= new CalculationService();
    }

    /** @return array{id:int,number:string,created_at:string,reused:bool} */
    public function save(string $module, array $params, string $copiedText, bool $isAdmin): array
    {
        $this->assertModule($module);
        $copiedText = trim(mb_substr($copiedText, 0, 20000));
        if ($copiedText === '') {
            throw new RuntimeException('Нечего сохранять: текст расчёта пуст.');
        }
        $result = $this->calculations->calculate($module, $params, $isAdmin);
        unset($result['admin']);
        $configVersion = (int)($result['config_version'] ?? 0);
        $mode = $isAdmin ? 'admin' : 'manager';
        $hash = hash('sha256', implode('|', [$module, $mode, $configVersion, self::canonicalJson($params), $copiedText]));

        $pdo = Database::connection();
        $table = Database::table('calculations');
        $stmt = $pdo->prepare("SELECT `id`,`created_at` FROM `{$table}` WHERE `input_hash`=? AND `created_at`>=? ORDER BY `id` DESC LIMIT 1");
        $stmt->execute([$hash, date('Y-m-d H:i:s', time() - self::DEDUP_SECONDS)]);
        if ($existing = $stmt->fetch()) {
            return ['id' => (int)$existing['id'], 'number' => self::number((int)$existing['id']), 'created_at' => (string)$existing['created_at'], 'reused' => true];
        }

        $now = date('Y-m-d H:i:s');
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`module_id`,`product_id`,`summary`,`selling_price`,`mode`,`input_json`,`result_json`,`copied_text`,`input_hash`,`config_version`,`app_version`,`created_at`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $module,
            isset($result['product_type']) ? mb_substr((string)$result['product_type'], 0, 120) : null,
            self::summary($copiedText, (string)($result['title'] ?? '')),
            isset($result['selling_price']) && is_numeric($result['selling_price']) ? round((float)$result['selling_price'], 2) : null,
            $mode,
            json_encode($params, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            $copiedText,
            $hash,
            $configVersion,
            (string)(AppConfig::version()['version'] ?? ''),
            $now,
        ]);
        $id = (int)$pdo->lastInsertId();
        return ['id' => $id, 'number' => self::number($id), 'created_at' => $now, 'reused' => false];
    }

    /** @return array{items:list<array<string,mixed>>,total:int,page:int,pages:int} */
    public function list(string $query = '', string $module = '', int $page = 1): array
    {
        $pdo = Database::connection();
        $table = Database::table('calculations');
        $where = ['`copied_text` IS NOT NULL'];
        $args = [];
        if ($module !== '') {
            $this->assertModule($module);
            $where[] = '`module_id`=?';
            $args[] = $module;
        }
        $query = trim($query);
        $order = '`id` DESC';
        if ($query !== '') {
            $digits = ltrim(preg_replace('/\D+/', '', $query) ?? '', '0');
            if ($digits !== '' && preg_match('/^\s*(№|n|#)?\s*\d+\s*$/iu', $query)) {
                $where[] = '(`id`=? OR `copied_text` LIKE ? ESCAPE \'!\')';
                $args[] = (int)$digits;
                $args[] = '%' . self::likeEscape($query) . '%';
                $order = 'CASE WHEN `id`=' . (int)$digits . ' THEN 0 ELSE 1 END, `id` DESC';
            } else {
                $where[] = '(`summary` LIKE ? ESCAPE \'!\' OR `copied_text` LIKE ? ESCAPE \'!\')';
                $like = '%' . self::likeEscape($query) . '%';
                $args[] = $like;
                $args[] = $like;
            }
        }
        $sqlWhere = implode(' AND ', $where);
        $count = $pdo->prepare("SELECT COUNT(*) FROM `{$table}` WHERE {$sqlWhere}");
        $count->execute($args);
        $total = (int)$count->fetchColumn();
        $pages = max(1, (int)ceil($total / self::PAGE_SIZE));
        $page = min(max(1, $page), $pages);
        $offset = ($page - 1) * self::PAGE_SIZE;
        $stmt = $pdo->prepare("SELECT `id`,`module_id`,`summary`,`selling_price`,`mode`,`config_version`,`created_at` FROM `{$table}` WHERE {$sqlWhere} ORDER BY {$order} LIMIT " . self::PAGE_SIZE . " OFFSET {$offset}");
        $stmt->execute($args);
        $current = $this->currentVersions();
        $items = array_map(fn(array $row) => $this->present($row, $current), $stmt->fetchAll(PDO::FETCH_ASSOC));
        return ['items' => $items, 'total' => $total, 'page' => $page, 'pages' => $pages];
    }

    /** @return array<string,mixed> */
    public function get(int $id): array
    {
        $row = $this->row($id);
        $item = $this->present($row, $this->currentVersions());
        $item['copied_text'] = (string)$row['copied_text'];
        $item['app_version'] = (string)$row['app_version'];
        return $item;
    }

    /** Re-runs a saved calculation with today's published prices. */
    public function recalculate(int $id, bool $isAdmin): array
    {
        $row = $this->row($id);
        $params = json_decode((string)$row['input_json'], true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($params)) {
            throw new RuntimeException('Параметры расчёта повреждены.');
        }
        try {
            $result = $this->calculations->calculate((string)$row['module_id'], $params, $isAdmin);
        } catch (RuntimeException $e) {
            throw new RuntimeException('С текущим прайсом этот расчёт не повторить: ' . $e->getMessage());
        }
        $then = $row['selling_price'] !== null ? (float)$row['selling_price'] : null;
        $now = isset($result['selling_price']) && is_numeric($result['selling_price']) ? round((float)$result['selling_price'], 2) : null;
        return [
            'id' => (int)$row['id'],
            'selling_price_then' => $then,
            'selling_price_now' => $now,
            'difference' => $then !== null && $now !== null ? round($now - $then, 2) : null,
            'config_version_then' => (int)$row['config_version'],
            'config_version_now' => (int)($result['config_version'] ?? 0),
        ];
    }

    public function delete(int $id): void
    {
        $this->row($id);
        $table = Database::table('calculations');
        Database::connection()->prepare("DELETE FROM `{$table}` WHERE `id`=?")->execute([$id]);
    }

    public static function number(int $id): string
    {
        return "№\u{00A0}" . $id;
    }

    private function row(int $id): array
    {
        $table = Database::table('calculations');
        $stmt = Database::connection()->prepare("SELECT * FROM `{$table}` WHERE `id`=? AND `copied_text` IS NOT NULL LIMIT 1");
        $stmt->execute([$id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) {
            throw new RuntimeException('Расчёт не найден.');
        }
        return $row;
    }

    /** @param array<string,int> $current */
    private function present(array $row, array $current): array
    {
        $module = (string)$row['module_id'];
        $version = (int)$row['config_version'];
        $now = $current[$module] ?? null;
        return [
            'id' => (int)$row['id'],
            'number' => self::number((int)$row['id']),
            'module' => $module,
            'summary' => (string)($row['summary'] ?? ''),
            'selling_price' => $row['selling_price'] !== null ? (float)$row['selling_price'] : null,
            'mode' => (string)$row['mode'],
            'config_version' => $version,
            'prices_updated_since' => $now !== null && $now !== $version,
            'created_at' => (string)$row['created_at'],
        ];
    }

    /** @return array<string,int> */
    private function currentVersions(): array
    {
        $out = [];
        foreach (self::MODULES as $module) {
            $out[$module] = $this->calculations->configVersion($module);
        }
        return $out;
    }

    private function assertModule(string $module): void
    {
        if (!in_array($module, self::MODULES, true)) {
            throw new RuntimeException('Неизвестный калькулятор.');
        }
    }

    private static function summary(string $text, string $fallback): string
    {
        $lines = array_values(array_filter(array_map('trim', preg_split('/\R/u', $text) ?: []), static fn($l) => $l !== ''));
        $summary = implode(' — ', array_slice($lines, 0, 2));
        if ($summary === '') $summary = $fallback;
        return mb_substr($summary, 0, 255);
    }

    private static function canonicalJson(mixed $value): string
    {
        $sort = static function (mixed $v) use (&$sort): mixed {
            if (!is_array($v)) return $v;
            if (!array_is_list($v)) ksort($v);
            return array_map($sort, $v);
        };
        return json_encode($sort($value), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    private static function likeEscape(string $value): string
    {
        return strtr($value, ['!' => '!!', '%' => '!%', '_' => '!_']);
    }
}
