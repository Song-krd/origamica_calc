<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use CalcV2\Config\AppConfig;
use CalcV2\Database;
use CalcV2\Security\AdminAccess;
use CalcV2\Security\Auth;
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
    public const MODULES = Modules::ALL;
    /** History kinds shown in the list: a single calculation or a multi-item proposal. */
    public const PROPOSAL_MODULE = 'proposal';
    public const COMMENT_MAX = 1000;
    /** The same calculation copied again within this window reuses its number. */
    private const DEDUP_SECONDS = 7200;
    private const PAGE_SIZE = 50;

    public function __construct(private ?CalculationService $calculations = null)
    {
        $this->calculations ??= new CalculationService();
    }

    /**
     * Internal comment: plain multi-line text, never part of client/supplier texts and never
     * affecting the price. Longer text is rejected instead of being cut silently.
     */
    public static function normalizeComment(?string $comment): string
    {
        $value = str_replace(["\r\n", "\r"], "\n", (string)$comment);
        $clean = preg_replace('/[^\P{C}\n\t]+/u', '', $value);
        if ($clean === null) {
            throw new RuntimeException('Комментарий содержит недопустимые символы.');
        }
        $clean = trim($clean);
        if (mb_strlen($clean) > self::COMMENT_MAX) {
            throw new RuntimeException('Комментарий не должен быть длиннее ' . self::COMMENT_MAX . ' символов.');
        }
        return $clean;
    }

    /**
     * Search helpers stored with the comment: lower-cased text and the digits of every
     * phone-like number, so "9991234567" finds "+7 (999) 123-45-67".
     *
     * @return array{0:string,1:string}
     */
    public static function commentIndex(string $comment): array
    {
        $digits = [];
        if (preg_match_all('/\+?\d[\d\s().\-–—]{2,}\d/u', $comment, $m)) {
            foreach ($m[0] as $chunk) {
                $only = preg_replace('/\D+/', '', $chunk) ?? '';
                if (strlen($only) >= 4) $digits[$only] = true;
            }
        }
        return [mb_strtolower($comment), implode(' ', array_keys($digits))];
    }

    /** @return array{id:int,number:string,created_at:string,reused:bool} */
    public function save(string $module, array $params, string $copiedText, bool $isAdmin, string $comment = ''): array
    {
        $this->assertModule($module);
        $comment = self::normalizeComment($comment);
        $copiedText = trim(mb_substr($copiedText, 0, 20000));
        if ($copiedText === '') {
            throw new RuntimeException('Нечего сохранять: текст расчёта пуст.');
        }
        $result = $this->calculations->calculate($module, $params, $isAdmin);
        unset($result['admin']);
        $configVersion = (int)($result['config_version'] ?? 0);
        $mode = $isAdmin ? 'admin' : 'manager';
        $parts = [$module, $mode, $configVersion, self::canonicalJson($params), $copiedText];
        // A different comment is a different record: it must not be lost to deduplication.
        // Without a comment the hash is the same as before, so older records still deduplicate.
        if ($comment !== '') $parts[] = 'c:' . hash('sha256', $comment);
        // Одинаковый расчёт двух сотрудников — две записи: каждый видит свою историю.
        $userId = Auth::userId();
        if ($userId !== null) $parts[] = 'u:' . $userId;
        $hash = hash('sha256', implode('|', $parts));

        $pdo = Database::connection();
        $table = Database::table('calculations');
        $stmt = $pdo->prepare("SELECT `id`,`created_at` FROM `{$table}` WHERE `input_hash`=? AND `created_at`>=? ORDER BY `id` DESC LIMIT 1");
        $stmt->execute([$hash, date('Y-m-d H:i:s', time() - self::DEDUP_SECONDS)]);
        if ($existing = $stmt->fetch()) {
            return ['id' => (int)$existing['id'], 'number' => self::number((int)$existing['id']), 'created_at' => (string)$existing['created_at'], 'reused' => true];
        }

        $now = date('Y-m-d H:i:s');
        [$commentSearch, $commentDigits] = self::commentIndex($comment);
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`module_id`,`product_id`,`summary`,`selling_price`,`mode`,`user_id`,`input_json`,`result_json`,`copied_text`,`input_hash`,`config_version`,`app_version`,`created_at`,`comment`,`comment_search`,`comment_digits`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $module,
            isset($result['product_type']) ? mb_substr((string)$result['product_type'], 0, 120) : null,
            self::summary($copiedText, (string)($result['title'] ?? '')),
            isset($result['selling_price']) && is_numeric($result['selling_price']) ? round((float)$result['selling_price'], 2) : null,
            $mode,
            $userId,
            json_encode($params, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            $copiedText,
            $hash,
            $configVersion,
            (string)(AppConfig::version()['version'] ?? ''),
            $now,
            $comment !== '' ? $comment : null,
            $comment !== '' ? $commentSearch : null,
            $commentDigits !== '' ? $commentDigits : null,
        ]);
        $id = (int)$pdo->lastInsertId();
        return ['id' => $id, 'number' => self::number($id), 'created_at' => $now, 'reused' => false];
    }

    /**
     * Поиск по истории. Запрос делится на слова, и запись должна содержать каждое из них
     * (в любом поле: краткое описание, полный текст, название, комментарий, телефон, автор).
     * Фраза в кавычках ищется целиком. Русские слова ищутся по основе, поэтому «Иванову»
     * находит «Иванов», а «брошюры» — «брошюра». Запрос только из номера или телефона
     * обрабатывается как раньше: номер записи или цифры телефона из комментария.
     * Период $from/$to — даты Y-m-d включительно; пустая дата не ограничивает.
     *
     * @return array{items:list<array<string,mixed>>,total:int,page:int,pages:int,terms:list<string>}
     */
    public function list(string $query = '', string $module = '', int $page = 1, bool $mine = false, string $from = '', string $to = '', bool $isAdmin = false): array
    {
        $pdo = Database::connection();
        $table = Database::table('calculations');
        // Proposal items are rows without a copied text: they never appear in the list.
        $where = ['c.`copied_text` IS NOT NULL', "c.`kind` IN ('single','proposal')"];
        $args = [];
        $owner = self::ownerScope() ?? ($mine ? Auth::userId() : null);
        if ($owner !== null) {
            $where[] = 'c.`user_id`=?';
            $args[] = $owner;
        }
        if ($module !== '') {
            if ($module !== self::PROPOSAL_MODULE) $this->assertModule($module);
            $where[] = 'c.`module_id`=?';
            $args[] = $module;
        }
        $fromDate = self::date($from);
        $toDate = self::date($to);
        if ($fromDate !== null && $toDate !== null && $fromDate > $toDate) {
            [$fromDate, $toDate] = [$toDate, $fromDate];
        }
        if ($fromDate !== null) {
            $where[] = 'c.`created_at`>=?';
            $args[] = $fromDate . ' 00:00:00';
        }
        if ($toDate !== null) {
            $where[] = 'c.`created_at`<?';
            $args[] = date('Y-m-d', strtotime($toDate . ' +1 day')) . ' 00:00:00';
        }
        $order = 'c.`id` DESC';
        $terms = self::searchTerms($query);
        foreach ($terms as $term) {
            $or = [];
            if ($term['id'] !== null) {
                $or[] = 'c.`id`=?';
                $args[] = $term['id'];
                // Номер записи, набранный целиком, — первым в списке.
                if (count($terms) === 1) $order = 'CASE WHEN c.`id`=' . $term['id'] . ' THEN 0 ELSE 1 END, c.`id` DESC';
            }
            if (!$term['id_only']) {
                $like = '%' . self::likeEscape($term['like']) . '%';
                foreach (['c.`summary`', 'c.`copied_text`', 'c.`comment_search`', 'c.`title`', 'u.`name`'] as $column) {
                    $or[] = "{$column} LIKE ? ESCAPE '!'";
                    $args[] = $like;
                }
            }
            if ($term['phone'] !== '') {
                $or[] = "c.`comment_digits` LIKE ? ESCAPE '!'";
                $args[] = '%' . $term['phone'] . '%';
            }
            $where[] = '(' . implode(' OR ', $or) . ')';
        }
        $sqlWhere = implode(' AND ', $where);
        $users = Database::table('users');
        $join = "LEFT JOIN `{$users}` u ON u.`id`=c.`user_id`";
        $count = $pdo->prepare("SELECT COUNT(*) FROM `{$table}` c {$join} WHERE {$sqlWhere}");
        $count->execute($args);
        $total = (int)$count->fetchColumn();
        $pages = max(1, (int)ceil($total / self::PAGE_SIZE));
        $page = min(max(1, $page), $pages);
        $offset = ($page - 1) * self::PAGE_SIZE;
        $textColumn = $terms ? ',c.`copied_text`' : '';
        $profitColumn = $isAdmin ? ",CASE WHEN c.`kind`='proposal' THEN c.`result_json` END AS `proposal_result`" : '';
        $stmt = $pdo->prepare("SELECT c.`id`,c.`module_id`,c.`kind`,c.`title`,c.`summary`,c.`selling_price`,c.`mode`,c.`config_version`,c.`created_at`,c.`comment`,c.`version_no`{$textColumn}{$profitColumn},(SELECT COUNT(*) FROM `{$table}` i WHERE i.`proposal_id`=c.`id`) AS `items_count`,u.`name` AS `author` FROM `{$table}` c {$join} WHERE {$sqlWhere} ORDER BY {$order} LIMIT " . self::PAGE_SIZE . " OFFSET {$offset}");
        $stmt->execute($args);
        $current = $this->currentVersions();
        $words = array_values(array_filter(array_map(static fn(array $t): string => $t['like'], array_filter($terms, static fn(array $t): bool => !$t['id_only']))));
        $items = array_map(function (array $row) use ($current, $words, $isAdmin): array {
            $item = $this->present($row, $current);
            if ($isAdmin && $item['kind'] === 'proposal') {
                $item['profit'] = self::proposalProfit($row['proposal_result']);
            }
            if ($words) $item['match'] = self::matchSnippet($row, $item, $words);
            return $item;
        }, $stmt->fetchAll(PDO::FETCH_ASSOC));
        return ['items' => $items, 'total' => $total, 'page' => $page, 'pages' => $pages, 'terms' => $words];
    }

    /** Не больше стольких слов из запроса участвуют в поиске. */
    private const MAX_TERMS = 8;
    /** Окончания русских слов, которые отбрасываются при поиске (длинные — первыми). */
    private const ENDINGS = ['иями', 'ями', 'ами', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ией', 'иям', 'иях', 'ов', 'ев', 'ей', 'ой', 'ий', 'ый', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ую', 'юю', 'ия', 'ию', 'ии', 'у', 'ю', 'а', 'я', 'о', 'е', 'ы', 'и', 'ь', 'й'];

    /**
     * Слова запроса. Каждое: like — что искать подстрокой (основа слова в нижнем регистре),
     * id — номер записи, если слово похоже на номер, id_only — «№ 15» ищет только номер,
     * phone — цифры телефона для поиска в комментарии.
     *
     * @return list<array{like:string,id:?int,id_only:bool,phone:string}>
     */
    public static function searchTerms(string $query): array
    {
        $query = trim(preg_replace('/[\p{C}]+/u', ' ', $query) ?? '');
        if ($query === '') return [];
        $query = mb_substr($query, 0, 200);
        // Запрос целиком — телефон: «+7 (999) 123-45-67» не делится на слова.
        if (preg_match('/^[\s+()\-–—.\d]+$/u', $query)) {
            $digits = preg_replace('/\D+/', '', $query) ?? '';
            $number = ltrim($digits, '0');
            $isNumber = preg_match('/^\d+$/', $query) === 1 && $number !== '' && strlen($number) <= 18;
            return [[
                'like' => mb_strtolower($query),
                'id' => $isNumber ? (int)$number : null,
                'id_only' => false,
                'phone' => strlen($digits) >= 4 ? $digits : '',
            ]];
        }
        preg_match_all('/"([^"]+)"|«([^»]+)»|(\S+)/u', $query, $m, PREG_SET_ORDER);
        $terms = [];
        foreach ($m as $match) {
            $phrase = ($match[1] ?? '') !== '' || ($match[2] ?? '') !== '';
            $raw = trim($phrase ? ($match[1] !== '' ? $match[1] : $match[2]) : $match[3]);
            if ($raw === '') continue;
            // «№15», «#15», «№ 15» — номер записи.
            if (!$phrase && preg_match('/^(№|#)\s*0*(\d{1,18})$/u', $raw, $id)) {
                $terms[] = ['like' => '', 'id' => (int)$id[2], 'id_only' => true, 'phone' => ''];
                continue;
            }
            if (!$phrase && preg_match('/^(№|#)$/u', $raw)) continue;
            $word = mb_strtolower($phrase ? $raw : trim($raw, " \t,;:!?()[]{}\"'«»"));
            if ($word === '') continue;
            $digits = preg_match('/^\d+$/', $word) ? ltrim($word, '0') : '';
            $terms[] = [
                'like' => $phrase ? $word : self::stem($word),
                'id' => $digits !== '' && strlen($digits) <= 18 ? (int)$digits : null,
                'id_only' => false,
                'phone' => '',
            ];
            if (count($terms) >= self::MAX_TERMS) break;
        }
        // Одинаковые слова не нужны дважды.
        $unique = [];
        foreach ($terms as $term) $unique[json_encode($term, JSON_UNESCAPED_UNICODE)] = $term;
        return array_values($unique);
    }

    /**
     * Основа русского слова: без падежного окончания, чтобы находить другие формы.
     * Короткие слова, числа и латиница не меняются; основа не короче четырёх букв.
     */
    public static function stem(string $word): string
    {
        if (mb_strlen($word) < 5 || !preg_match('/^[а-яё\-]+$/u', $word)) return $word;
        foreach (self::ENDINGS as $ending) {
            $length = mb_strlen($ending);
            if (mb_substr($word, -$length) === $ending && mb_strlen($word) - $length >= 4) {
                return mb_substr($word, 0, -$length);
            }
        }
        return $word;
    }

    /**
     * Где нашлось совпадение, если его не видно в строке списка: фрагмент полного текста
     * или комментария вокруг первого найденного слова. Пустая строка — совпадение видно и так.
     */
    private static function matchSnippet(array $row, array $item, array $words): string
    {
        $visible = self::fold($item['summary'] . ' ' . $item['title'] . ' ' . $item['comment_preview'] . ' ' . ($item['author'] ?? ''));
        $missing = array_values(array_filter($words, static fn(string $w): bool => !str_contains($visible, self::fold($w))));
        if (!$missing) return '';
        foreach ([(string)($row['comment'] ?? ''), (string)($row['copied_text'] ?? '')] as $source) {
            $text = trim(preg_replace('/\s+/u', ' ', $source) ?? '');
            if ($text === '') continue;
            $position = mb_strpos(self::fold($text), self::fold($missing[0]));
            if ($position === false) continue;
            $start = max(0, $position - 40);
            $snippet = mb_substr($text, $start, 120);
            return ($start > 0 ? '…' : '') . $snippet . ($start + 120 < mb_strlen($text) ? '…' : '');
        }
        return '';
    }

    /** Нижний регистр и «ё» как «е» — так же сравнивает база (utf8mb4_unicode_ci). */
    private static function fold(string $text): string
    {
        return str_replace('ё', 'е', mb_strtolower($text));
    }

    private static function date(string $value): ?string
    {
        $value = trim($value);
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return null;
        [$y, $m, $d] = array_map('intval', explode('-', $value));
        return checkdate($m, $d, $y) ? $value : null;
    }

    /** @return array<string,mixed> */
    public function get(int $id, bool $isAdmin = false): array
    {
        $row = $this->row($id);
        $item = $this->present($row, $this->currentVersions());
        $item['copied_text'] = (string)$row['copied_text'];
        $item['app_version'] = (string)$row['app_version'];
        $item['comment'] = (string)($row['comment'] ?? '');
        $item['based_on_id'] = $row['based_on_id'] !== null ? (int)$row['based_on_id'] : null;
        if ($item['kind'] === 'proposal') {
            if ($isAdmin) {
                $item['profit'] = self::proposalProfit($row['result_json']);
            }
            $item['items'] = $this->proposalItems($id, $isAdmin);
            $item['items_count'] = count($item['items']);
            if ($isAdmin) {
                $costs = array_column($item['items'], 'production_cost');
                $item['production_cost'] = $costs && !in_array(null, $costs, true)
                    ? round(array_sum($costs), 2)
                    : null;
            }
        }
        return $item;
    }

    private static function proposalProfit(?string $json): ?float
    {
        $result = json_decode($json ?? '', true);
        $profit = $result['profit'] ?? null;
        return is_numeric($profit) ? (float)$profit : null;
    }

    /**
     * Items of a saved proposal as the browser needs them to reopen it. Prices and texts are
     * the stored historical ones; internal markup values never leave the server for a manager.
     *
     * @return list<array<string,mixed>>
     */
    public function proposalItems(int $proposalId, bool $isAdmin): array
    {
        $table = Database::table('calculations');
        $pdo = Database::connection();
        $head = $pdo->prepare("SELECT `input_json` FROM `{$table}` WHERE `id`=? AND `kind`='proposal'");
        $head->execute([$proposalId]);
        $forms = [];
        $decoded = json_decode((string)$head->fetchColumn(), true);
        foreach ((array)($decoded['items'] ?? []) as $index => $entry) {
            $forms[$index] = is_array($entry) && isset($entry['form']) && is_array($entry['form']) ? $entry['form'] : null;
        }
        $stmt = $pdo->prepare("SELECT * FROM `{$table}` WHERE `proposal_id`=? AND `kind`='item' ORDER BY `position`, `id`");
        $stmt->execute([$proposalId]);
        $out = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $index => $row) {
            $params = json_decode((string)$row['input_json'], true);
            $params = is_array($params) ? $params : [];
            if (!$isAdmin) unset($params['main_markup_percentage']);
            $result = json_decode((string)$row['result_json'], true);
            $result = is_array($result) ? $result : [];
            $item = [
                'module' => (string)$row['module_id'],
                'title' => (string)($row['title'] ?? ''),
                'params' => $params,
                'form' => $forms[$index] ?? null,
                'quantity' => $row['quantity'] !== null ? (int)$row['quantity'] : null,
                'calculation_quantity' => isset($result['calculation_quantity']) ? (int)$result['calculation_quantity'] : null,
                'selling_price' => $row['selling_price'] !== null ? (float)$row['selling_price'] : null,
                'unit_price' => $row['unit_price'] !== null ? (float)$row['unit_price'] : null,
                'production_time' => (string)($result['production_time']['label'] ?? ''),
                'delivery_included' => (bool)$row['delivery_included'],
                'description' => (string)($row['summary'] ?? ''),
                'config_version' => (int)$row['config_version'],
            ];
            if ($isAdmin) {
                $cost = $result['production_cost'] ?? null;
                $item['production_cost'] = is_numeric($cost) ? (float)$cost : null;
            }
            $out[] = $item;
        }
        return $out;
    }

    /** Re-runs a saved calculation with today's published prices. */
    public function recalculate(int $id, bool $isAdmin): array
    {
        $row = $this->row($id);
        if ((string)$row['kind'] === 'proposal') {
            return $this->recalculateProposal($row, $isAdmin);
        }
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

    /**
     * The proposal is recalculated item by item with today's prices; the stored record is
     * never changed. One item that can no longer be calculated fails the whole comparison.
     */
    private function recalculateProposal(array $row, bool $isAdmin): array
    {
        $table = Database::table('calculations');
        $stmt = Database::connection()->prepare("SELECT `module_id`,`title`,`input_json`,`selling_price` FROM `{$table}` WHERE `proposal_id`=? AND `kind`='item' ORDER BY `position`,`id`");
        $stmt->execute([(int)$row['id']]);
        $cents = 0;
        $version = 0;
        $changed = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $item) {
            $params = json_decode((string)$item['input_json'], true);
            try {
                $result = $this->calculations->calculate((string)$item['module_id'], is_array($params) ? $params : [], $isAdmin);
            } catch (RuntimeException $e) {
                throw new RuntimeException('С текущим прайсом позицию «' . (string)$item['title'] . '» не повторить: ' . $e->getMessage());
            }
            $now = round((float)($result['selling_price'] ?? 0), 2);
            $cents += (int)round($now * 100);
            $version = (int)($result['config_version'] ?? $version);
            $then = $item['selling_price'] !== null ? (float)$item['selling_price'] : null;
            if ($then === null || abs($then - $now) >= 0.005) {
                $changed[] = ['title' => (string)$item['title'], 'then' => $then, 'now' => $now];
            }
        }
        $then = $row['selling_price'] !== null ? (float)$row['selling_price'] : null;
        $now = round($cents / 100, 2);
        return [
            'id' => (int)$row['id'],
            'selling_price_then' => $then,
            'selling_price_now' => $now,
            'difference' => $then !== null ? round($now - $then, 2) : null,
            'config_version_then' => (int)$row['config_version'],
            'config_version_now' => $version,
            'changed_items' => $changed,
        ];
    }

    public function delete(int $id): void
    {
        $this->row($id);
        $table = Database::table('calculations');
        // A proposal takes its items with it; newer versions based on it stay.
        Database::transaction(static fn(PDO $pdo) => $pdo->prepare("DELETE FROM `{$table}` WHERE `id`=? OR (`kind`='item' AND `proposal_id`=?)")->execute([$id, $id]));
    }

    /**
     * Очистка истории. $olderThanDays = 0 — удалить всё; иначе только записи старше срока.
     * Позиции предложений удаляются вместе с предложением. Возвращает число удалённых строк.
     */
    public function clear(int $olderThanDays = 0): int
    {
        $table = Database::table('calculations');
        return Database::transaction(static function (PDO $pdo) use ($table, $olderThanDays): int {
            if ($olderThanDays <= 0) {
                return (int)$pdo->exec("DELETE FROM `{$table}`");
            }
            $stmt = $pdo->prepare("DELETE FROM `{$table}` WHERE `kind`<>'item' AND `created_at` < (NOW() - INTERVAL ? DAY)");
            $stmt->execute([$olderThanDays]);
            return $stmt->rowCount()
                + (int)$pdo->exec("DELETE c FROM `{$table}` c LEFT JOIN `{$table}` p ON p.`id`=c.`proposal_id` WHERE c.`kind`='item' AND p.`id` IS NULL");
        });
    }

    /**
     * Чьи записи видит текущий пользователь: null — все (администратор), иначе id менеджера.
     * Без входа (CLI, тесты) — все записи: доступ к API без входа закрыт в api.php.
     */
    public static function ownerScope(): ?int
    {
        $user = Auth::user();
        if ($user === null || AdminAccess::isAdminAuthenticated()) {
            return null;
        }
        return (int)$user['id'];
    }

    public static function number(int $id): string
    {
        return "№\u{00A0}" . $id;
    }

    private function row(int $id): array
    {
        $table = Database::table('calculations');
        $users = Database::table('users');
        $owner = self::ownerScope();
        $stmt = Database::connection()->prepare("SELECT c.*, u.`name` AS `author` FROM `{$table}` c LEFT JOIN `{$users}` u ON u.`id`=c.`user_id` WHERE c.`id`=? AND c.`copied_text` IS NOT NULL" . ($owner !== null ? ' AND c.`user_id`=?' : '') . ' LIMIT 1');
        $stmt->execute($owner !== null ? [$id, $owner] : [$id]);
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
        $comment = (string)($row['comment'] ?? '');
        $firstLine = $comment === '' ? '' : (string)(preg_split('/\R/u', $comment)[0] ?? '');
        return [
            'id' => (int)$row['id'],
            'number' => self::number((int)$row['id']),
            'module' => $module,
            'kind' => (string)($row['kind'] ?? 'single'),
            'title' => (string)($row['title'] ?? ''),
            'items_count' => (int)($row['items_count'] ?? 0),
            'version_no' => (int)($row['version_no'] ?? 1),
            'comment_preview' => mb_strlen($firstLine) > 90 ? mb_substr($firstLine, 0, 89) . '…' : $firstLine,
            'has_comment' => $comment !== '',
            'summary' => (string)($row['summary'] ?? ''),
            'selling_price' => $row['selling_price'] !== null ? (float)$row['selling_price'] : null,
            'mode' => (string)$row['mode'],
            'config_version' => $version,
            'prices_updated_since' => $now !== null && $now !== $version,
            'created_at' => (string)$row['created_at'],
            'author' => isset($row['author']) ? (string)$row['author'] : null,
        ];
    }

    /** @return array<string,int> */
    private function currentVersions(): array
    {
        $out = [];
        foreach (self::MODULES as $module) {
            $out[$module] = $this->calculations->configVersion($module);
        }
        // Proposals contain digital-print items only: they follow the digital price edition.
        $out[self::PROPOSAL_MODULE] = $out['sheet'];
        return $out;
    }

    public function assertModule(string $module): void
    {
        if (!in_array($module, self::MODULES, true)) {
            throw new RuntimeException('Неизвестный калькулятор.');
        }
    }

    public static function summary(string $text, string $fallback): string
    {
        $lines = array_values(array_filter(array_map('trim', preg_split('/\R/u', $text) ?: []), static fn($l) => $l !== ''));
        $summary = implode(' — ', array_slice($lines, 0, 2));
        if ($summary === '') $summary = $fallback;
        return mb_substr($summary, 0, 255);
    }

    public static function canonicalJson(mixed $value): string
    {
        $sort = static function (mixed $v) use (&$sort): mixed {
            if (!is_array($v)) return $v;
            if (!array_is_list($v)) ksort($v);
            return array_map($sort, $v);
        };
        return json_encode($sort($value), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    public static function likeEscape(string $value): string
    {
        return strtr($value, ['!' => '!!', '%' => '!%', '_' => '!_']);
    }
}
