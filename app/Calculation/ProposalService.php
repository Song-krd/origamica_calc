<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use CalcV2\Config\AppConfig;
use CalcV2\Configuration\ConfigRepository;
use CalcV2\Database;
use CalcV2\Security\Auth;
use PDO;
use PDOException;
use RuntimeException;
use Throwable;

/**
 * Commercial proposal made of several digital-print items.
 *
 * The proposal total is only the sum of the final server prices of its items (in kopecks,
 * without any extra markup, tax, rounding, discount, merging of print sheets or shared
 * delivery). The browser sends parameters and the prices it showed; the server recalculates
 * every item itself and compares. Internal cost fields are never stored or returned.
 */
final class ProposalService
{
    public const MODULES = ComparisonService::MODULES;
    public const MAX_ITEMS = 30;
    public const DEFAULT_TITLE = 'Коммерческое предложение';
    /** Шаблоны копирования по умолчанию; рабочие хранятся в конфигурации (copy_templates → proposal). */
    public const DEFAULT_TEMPLATE = "{head}\n\n{items}\n\nИтого по предложению: {total}";
    public const DEFAULT_ITEM_TEMPLATE = "{n}. {title} — {quantity}\n   {description}\n   {adjusted_note}\n   Стоимость: {price}\n   Срок: {lead_time}\n   {delivery_note}";
    private const DEDUP_SECONDS = 7200;
    private const MAX_PARAMS_BYTES = 65536;

    /** Parameters shown in the item description: [key, label] in display order. */
    private const DESCRIPTION = [
        'sheet' => [['paper_type', 'Бумага'], ['print_type', 'Печать'], ['post_processing', 'Обработка'], ['logistics', 'Доп. услуги']],
        'notepad' => [['pages', 'Страниц'], ['cover_paper', 'Обложка'], ['cover_print', 'Печать обложки'], ['cover_lamination', 'Ламинация обложки'],
            ['block_paper', 'Блок'], ['block_print', 'Печать блока'], ['binding', 'Крепление'], ['post_processing', 'Обработка'], ['logistics', 'Доп. услуги']],
        'brochure' => [['total_pages', 'Полос'], ['block_paper', 'Блок'], ['block_print', 'Печать блока'], ['block_lamination', 'Ламинация блока'],
            ['cover_paper', 'Обложка'], ['cover_print', 'Печать обложки'], ['cover_lamination', 'Ламинация обложки'], ['binding', 'Крепление'],
            ['post_processing', 'Обработка'], ['logistics', 'Доп. услуги']],
        'calendar' => [['header_paper', 'Шапка'], ['header_print', 'Печать шапки'], ['block_paper', 'Блок'], ['backing_paper', 'Подложка'],
            ['cover_paper', 'Обложка'], ['logistics', 'Доп. услуги']],
    ];

    /** @var callable(string,array,bool,bool):array */
    private $calculator;

    /** @param null|callable(string,array,bool,bool):array $calculator replaces the engine in tests */
    public function __construct(?CalculationService $calculations = null, ?callable $calculator = null)
    {
        if ($calculator === null) {
            $calculations ??= new CalculationService();
            $calculator = static fn(string $module, array $params, bool $isAdmin, bool $includeFinancials): array => $calculations->calculate($module, $params, $isAdmin, $includeFinancials);
        }
        $this->calculator = $calculator;
    }

    /** Delivery is an item service named «Доставка»; other extra services are listed separately. */
    public static function hasDelivery(array $result): bool
    {
        $names = (array)($result['selection']['logistics'] ?? []);
        foreach ((array)($result['logistics_details'] ?? []) as $detail) {
            if (is_array($detail)) $names[] = $detail['name'] ?? '';
        }
        foreach ($names as $name) {
            if (is_string($name) && preg_match('/доставк/iu', $name)) return true;
        }
        return false;
    }

    /**
     * Recalculates every item. Items that cannot be calculated are reported, never skipped.
     *
     * @param mixed $items list of {module, params, title?}
     * @param array<string,mixed>|null $expected prices the manager saw: {total, items:[..], config_version}
     * @return array<string,mixed>
     */
    public function calculate(mixed $items, bool $isAdmin, ?array $expected = null, string $title = ''): array
    {
        $evaluated = $this->evaluate($items, $isAdmin);
        return $this->publicView($evaluated, $expected, $isAdmin, self::cleanText($title, 120));
    }

    /**
     * @param array<string,mixed> $payload {items, comment?, title?, based_on_id?, request_key?, expected?, confirm_changes?}
     * @return array<string,mixed>
     */
    public function save(array $payload, bool $isAdmin): array
    {
        $comment = HistoryService::normalizeComment((string)($payload['comment'] ?? ''));
        $title = self::cleanText((string)($payload['title'] ?? ''), 120) ?: self::DEFAULT_TITLE;
        $requestKey = self::requestKey($payload['request_key'] ?? null);
        $pdo = Database::connection();
        $table = Database::table('calculations');

        // The same request repeated (double click, retry after a timeout) returns the same record.
        if ($requestKey !== null && ($existing = $this->findByKey($pdo, $table, $requestKey))) {
            return $existing;
        }

        $based = null;
        $basedId = (int)($payload['based_on_id'] ?? 0);
        if ($basedId > 0) {
            $owner = HistoryService::ownerScope();
            $stmt = $pdo->prepare("SELECT `id`,`version_no` FROM `{$table}` WHERE `id`=? AND `kind`='proposal'" . ($owner !== null ? ' AND `user_id`=?' : '') . ' LIMIT 1');
            $stmt->execute($owner !== null ? [$basedId, $owner] : [$basedId]);
            $based = $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
            if ($based === null) throw new RuntimeException('Исходное предложение не найдено.');
        }

        $evaluated = $this->evaluate($payload['items'] ?? null, $isAdmin, true);
        if ($evaluated['errors']) {
            throw new ProposalException('Часть позиций не удалось рассчитать. Предложение не сохранено: исправьте позиции и повторите.', ['errors' => $evaluated['errors']]);
        }
        $expected = isset($payload['expected']) && is_array($payload['expected']) ? $payload['expected'] : null;
        $confirmed = filter_var($payload['confirm_changes'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $view = $this->publicView($evaluated, $expected, $isAdmin);
        if ($view['changes'] !== null && !$confirmed) {
            throw new ProposalException('Цены изменились с момента показа. Проверьте разницу и подтвердите обновлённый результат.',
                ['changes' => $view['changes'], 'preview' => $view], 409);
        }

        $items = $evaluated['items'];
        $mode = $isAdmin ? 'admin' : 'manager';
        $configVersion = (int)$evaluated['config_version'];
        $userId = Auth::userId();
        $hash = hash('sha256', implode('|', [
            self::DEFAULT_TITLE, 'u:' . ($userId ?? ''), $mode, $configVersion, $title, hash('sha256', $comment),
            HistoryService::canonicalJson(array_map(static fn(array $i): array => [$i['module'], $i['title'], $i['params']], $items)),
        ]));
        $stmt = $pdo->prepare("SELECT `id`,`created_at`,`selling_price`,`version_no` FROM `{$table}` WHERE `input_hash`=? AND `kind`='proposal' AND `created_at`>=? ORDER BY `id` DESC LIMIT 1");
        $stmt->execute([$hash, date('Y-m-d H:i:s', time() - self::DEDUP_SECONDS)]);
        if ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            return $this->savedView((int)$row['id'], (string)$row['created_at'], true, (float)$row['selling_price'], (int)$row['version_no']);
        }

        $now = date('Y-m-d H:i:s');
        $total = $evaluated['total'];
        [$commentSearch, $commentDigits] = HistoryService::commentIndex($comment);
        $appVersion = (string)(AppConfig::version()['version'] ?? '');
        $summary = mb_substr($title . ' — ' . implode('; ', array_map(static fn(array $i): string => $i['title'], $items)), 0, 255);
        $proposalResult = [
            'total' => $total,
            'profit' => $evaluated['profit'],
            'config_version' => $configVersion,
            'delivery_items' => $view['delivery_items'],
            'items' => array_map(static fn(array $i): array => [
                'title' => $i['title'], 'module' => $i['module'], 'quantity' => $i['quantity'], 'selling_price' => $i['selling_price'],
                'unit_price' => $i['unit_price'], 'production_time' => $i['production_time'], 'delivery_included' => $i['delivery_included'],
            ], $items),
        ];
        $versionNo = $based ? (int)$based['version_no'] + 1 : 1;
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("INSERT INTO `{$table}` (`module_id`,`kind`,`title`,`summary`,`selling_price`,`mode`,`user_id`,`input_json`,`result_json`,`copied_text`,`input_hash`,`config_version`,`app_version`,`created_at`,`comment`,`comment_search`,`comment_digits`,`based_on_id`,`version_no`,`request_key`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
            $stmt->execute([
                HistoryService::PROPOSAL_MODULE, 'proposal', $title, $summary, $total, $mode, $userId,
                self::json(['items' => array_map(static fn(array $i): array => ['module' => $i['module'], 'title' => $i['title'], 'params' => $i['params'], 'form' => $i['_form']], $items)]),
                self::json($proposalResult), '(сохраняется)', $hash, $configVersion, $appVersion, $now,
                $comment !== '' ? $comment : null, $comment !== '' ? $commentSearch : null, $commentDigits !== '' ? $commentDigits : null,
                $based ? (int)$based['id'] : null, $versionNo, $requestKey,
            ]);
            $id = (int)$pdo->lastInsertId();
            $text = self::buildText($title, $items, $total, HistoryService::number($id));
            $pdo->prepare("UPDATE `{$table}` SET `copied_text`=? WHERE `id`=?")->execute([$text, $id]);
            $itemStmt = $pdo->prepare("INSERT INTO `{$table}` (`module_id`,`kind`,`product_id`,`title`,`summary`,`selling_price`,`mode`,`user_id`,`input_json`,`result_json`,`config_version`,`app_version`,`created_at`,`proposal_id`,`position`,`quantity`,`unit_price`,`delivery_included`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
            foreach ($items as $position => $item) {
                $itemStmt->execute([
                    $item['module'], 'item', isset($item['_result']['product_type']) ? mb_substr((string)$item['_result']['product_type'], 0, 120) : null,
                    $item['title'], mb_substr($item['description'], 0, 255), $item['selling_price'], $mode, $userId,
                    self::json($item['params']), self::json($item['_result']), $configVersion, $appVersion, $now,
                    $id, $position + 1, $item['quantity'], $item['unit_price'], $item['delivery_included'] ? 1 : 0,
                ]);
            }
            $pdo->commit();
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            // A parallel request with the same key won the race: return its record.
            if ($requestKey !== null && ($existing = $this->findByKey($pdo, $table, $requestKey))) return $existing;
            throw $e;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
        return $this->savedView($id, $now, false, $total, $versionNo);
    }

    /**
     * Server-side evaluation of the items. Internal keys start with "_".
     *
     * @return array{items:list<array<string,mixed>>,errors:list<array<string,mixed>>,total:float,profit:?float,config_version:int}
     */
    private function evaluate(mixed $items, bool $isAdmin, bool $includeFinancials = false): array
    {
        if (!is_array($items) || !array_is_list($items) || $items === []) {
            throw new RuntimeException('В предложении нет позиций.');
        }
        if (count($items) > self::MAX_ITEMS) {
            throw new RuntimeException('В предложении может быть не больше ' . self::MAX_ITEMS . ' позиций.');
        }
        $out = [];
        $errors = [];
        $versions = [];
        $cents = 0;
        $profitCents = $includeFinancials ? 0 : null;
        foreach ($items as $index => $raw) {
            $title = is_array($raw) ? self::cleanText((string)($raw['title'] ?? ''), 120) : '';
            try {
                if (!is_array($raw)) throw new RuntimeException('Позиция передана в неверном формате.');
                $module = (string)($raw['module'] ?? '');
                if (!in_array($module, self::MODULES, true)) {
                    throw new RuntimeException('В предложение можно добавлять листовую продукцию, блокноты, брошюры и календари.');
                }
                $params = $raw['params'] ?? null;
                if (!is_array($params)) throw new RuntimeException('У позиции нет параметров расчёта.');
                if (!$isAdmin) unset($params['main_markup_percentage']);
                if (strlen(self::json($params)) > self::MAX_PARAMS_BYTES) throw new RuntimeException('Слишком большие параметры позиции.');
                $result = ($this->calculator)($module, $params, $isAdmin, $includeFinancials);
                $profit = $result['_profit'] ?? null;
                if ($profitCents !== null) {
                    $profitCents = is_numeric($profit) ? $profitCents + (int)round($profit * 100) : null;
                }
                $cost = $result['_production_cost'] ?? $result['admin']['cost']['total'] ?? null;
                unset($result['admin'], $result['_profit'], $result['_production_cost']);
                if ($includeFinancials && is_numeric($cost)) {
                    $result['production_cost'] = (float)$cost;
                }
                $version = (int)($result['config_version'] ?? 0);
                $price = round((float)($result['selling_price'] ?? 0), 2);
                $unit = isset($result['price_per_piece']) && is_numeric($result['price_per_piece']) ? round((float)$result['price_per_piece'], 2) : null;
                $time = (array)($result['production_time'] ?? []);
                $requested = (int)($result['requested_quantity'] ?? $result['quantity'] ?? $params['quantity'] ?? 0);
                $calculation = (int)($result['calculation_quantity'] ?? $requested);
                $format = (string)($result['format']['label'] ?? '');
                $product = (string)($result['title'] ?? $module);
                $out[] = [
                    'index' => $index, 'module' => $module,
                    'title' => $title !== '' ? $title : trim($product . ($format !== '' ? ' ' . $format : '')),
                    'product' => $product, 'format' => $format, 'params' => $params,
                    'quantity' => $requested, 'calculation_quantity' => $calculation, 'quantity_adjusted' => $calculation !== $requested,
                    'selling_price' => $price, 'unit_price' => $unit,
                    'production_time' => (string)($time['label'] ?? ''),
                    'delivery_included' => self::hasDelivery($result),
                    'description' => self::describe($module, $params, $format),
                    'config_version' => $version, '_result' => $result,
                    '_production_cost' => is_numeric($cost) ? (float)$cost : null,
                    '_form' => self::cleanForm($raw['form'] ?? null),
                ];
                $versions[$version] = true;
                $cents += (int)round($price * 100);
            } catch (RuntimeException $e) {
                $errors[] = ['index' => $index, 'title' => $title, 'message' => $e->getMessage()];
            } catch (Throwable $e) {
                error_log('[Calculator V2] proposal item: ' . get_class($e));
                $errors[] = ['index' => $index, 'title' => $title, 'message' => 'Не удалось рассчитать позицию.'];
            }
        }
        if (count($versions) > 1) {
            // Items of one calculation must use one price edition; never mix editions silently.
            throw new ProposalException('Позиции рассчитаны по разным редакциям прайса. Повторите пересчёт.', [], 409);
        }
        return ['items' => $out, 'errors' => $errors, 'total' => round($cents / 100, 2), 'profit' => $profitCents === null ? null : round($profitCents / 100, 2), 'config_version' => $versions ? (int)array_key_first($versions) : 0];
    }

    /** @param array{items:list<array<string,mixed>>,errors:list<array<string,mixed>>,total:float,profit:?float,config_version:int} $evaluated */
    private function publicView(array $evaluated, ?array $expected, bool $isAdmin, string $title = ''): array
    {
        $items = array_map(static function (array $i) use ($isAdmin): array {
            if ($isAdmin) {
                $i['production_cost'] = $i['_production_cost'];
            }
            unset($i['_result'], $i['_form'], $i['_production_cost']);
            return $i;
        }, $evaluated['items']);
        $delivery = [];
        foreach ($items as $position => $item) {
            if ($item['delivery_included']) $delivery[] = $position;
        }
        $complete = !$evaluated['errors'];
        $changes = $complete && $expected !== null ? self::diff($evaluated, $expected) : null;
        return [
            'ok' => $complete,
            'items' => $items,
            'errors' => $evaluated['errors'],
            'total' => $complete ? $evaluated['total'] : null,
            'config_version' => $evaluated['config_version'],
            'delivery_items' => $delivery,
            'changes' => $changes,
            'text' => $complete ? self::buildText($title !== '' ? $title : null, $evaluated['items'], $evaluated['total'], null) : null,
        ];
    }

    /** @return array<string,mixed>|null */
    private static function diff(array $evaluated, array $expected): ?array
    {
        $changes = ['config_version' => null, 'total' => null, 'items' => []];
        $any = false;
        if (isset($expected['config_version']) && (int)$expected['config_version'] !== (int)$evaluated['config_version']) {
            $changes['config_version'] = ['was' => (int)$expected['config_version'], 'now' => (int)$evaluated['config_version']];
            $any = true;
        }
        $prices = isset($expected['items']) && is_array($expected['items']) ? array_values($expected['items']) : [];
        foreach ($evaluated['items'] as $position => $item) {
            $was = $prices[$position] ?? null;
            if (!is_numeric($was) || (int)round((float)$was * 100) !== (int)round($item['selling_price'] * 100)) {
                $changes['items'][] = ['index' => $position, 'title' => $item['title'], 'was' => is_numeric($was) ? round((float)$was, 2) : null, 'now' => $item['selling_price']];
                $any = true;
            }
        }
        if (isset($expected['total']) && is_numeric($expected['total']) && (int)round((float)$expected['total'] * 100) !== (int)round($evaluated['total'] * 100)) {
            $changes['total'] = ['was' => round((float)$expected['total'], 2), 'now' => $evaluated['total']];
            $any = true;
        }
        return $any ? $changes : null;
    }

    /** Шаблон предложения из конфигурации; при любой проблеме — встроенный по умолчанию. @return array{template:string,item_template:string} */
    private static function loadTemplate(): array
    {
        $tpl = ['template' => self::DEFAULT_TEMPLATE, 'item_template' => self::DEFAULT_ITEM_TEMPLATE];
        try {
            $module = (new ConfigRepository())->publicCopyTemplates()['modules']['proposal'] ?? null;
            foreach ((array)($module['templates'] ?? []) as $t) {
                if (!is_array($t) || ($t['enabled'] ?? true) === false || trim((string)($t['template'] ?? '')) === '') continue;
                $tpl['template'] = (string)$t['template'];
                if (trim((string)($t['item_template'] ?? '')) !== '') $tpl['item_template'] = (string)$t['item_template'];
                break;
            }
        } catch (Throwable) { /* Текст по умолчанию. */ }
        return $tpl;
    }

    /**
     * Та же логика, что renderCopyTemplate в интерфейсе: строка с пустой переменной пропускается;
     * в строке с запятыми пропускаются только пустые части.
     *
     * @param array<string,string> $context
     */
    public static function renderTemplate(string $template, array $context): string
    {
        $isEmpty = static fn(string $k): bool => trim((string)($context[$k] ?? '')) === '';
        $fill = static fn(string $text): string => (string)preg_replace_callback('/\{([a-z0-9_]+)\}/i', static fn(array $m): string => (string)($context[$m[1]] ?? ''), $text);
        $keys = static function (string $text): array {
            preg_match_all('/\{([a-z0-9_]+)\}/i', $text, $m);
            return $m[1];
        };
        $out = [];
        foreach (explode("\n", str_replace("\r\n", "\n", $template)) as $line) {
            $vars = $keys($line);
            if (count($vars) > 1 && str_contains($line, ',')) {
                $parts = array_values(array_filter(array_map('trim', explode(',', $line)), static function (string $part) use ($keys, $isEmpty): bool {
                    foreach ($keys($part) as $k) if ($isEmpty($k)) return false;
                    return true;
                }));
                if ($parts) $out[] = $fill(implode(', ', $parts));
                continue;
            }
            foreach ($vars as $k) if ($isEmpty($k)) continue 2;
            $out[] = $fill($line);
        }
        return trim((string)preg_replace("/\n{3,}/", "\n\n", implode("\n", $out)));
    }

    /**
     * @param list<array<string,mixed>> $items
     * @param null|array{template:string,item_template:string} $tpl
     */
    public static function buildText(?string $title, array $items, float $total, ?string $number, ?array $tpl = null): string
    {
        $tpl ??= self::loadTemplate();
        $money = static fn(float $v): string => number_format($v, 2, ',', "\u{00A0}") . "\u{00A0}₽";
        $qty = static fn(int $v): string => number_format($v, 0, '', "\u{00A0}") . "\u{00A0}шт.";
        $num = static fn(float $v): string => number_format($v, 2, ',', "\u{00A0}");
        $head = self::DEFAULT_TITLE . ($number !== null ? ' ' . $number : '');
        if ($title !== null && $title !== '' && $title !== self::DEFAULT_TITLE) $head .= ': ' . $title;
        $blocks = [];
        foreach (array_values($items) as $n => $item) {
            $unit = $item['unit_price'] !== null ? $money((float)$item['unit_price']) : '';
            $blocks[] = self::renderTemplate($tpl['item_template'], [
                'n' => (string)($n + 1),
                'title' => (string)$item['title'],
                'quantity' => $qty((int)$item['quantity']),
                'description' => (string)$item['description'],
                'description_lines' => str_replace('; ', "\n", (string)$item['description']),
                'product' => (string)($item['product'] ?? ''),
                'format' => (string)($item['format'] ?? ''),
                'quantity_number' => number_format((int)$item['quantity'], 0, '', "\u{00A0}"),
                'calculation_quantity' => !empty($item['quantity_adjusted']) ? $qty((int)$item['calculation_quantity']) : '',
                'total_number' => $num((float)$item['selling_price']),
                'unit_price_number' => $item['unit_price'] !== null ? $num((float)$item['unit_price']) : '',
                'adjusted_note' => !empty($item['quantity_adjusted']) ? 'Рассчитано на ' . $qty((int)$item['calculation_quantity']) . ' по производственной кратности' : '',
                'total' => $money((float)$item['selling_price']),
                'unit_price' => $unit,
                'price' => $money((float)$item['selling_price']) . ($unit !== '' ? ' (' . $unit . ' / шт.)' : ''),
                'lead_time' => (string)$item['production_time'],
                'delivery_note' => !empty($item['delivery_included']) ? 'Доставка включена в стоимость позиции' : '',
            ]);
        }
        return self::renderTemplate($tpl['template'], [
            'head' => $head,
            'title' => ($title !== null && $title !== self::DEFAULT_TITLE) ? $title : '',
            'number' => $number ?? '',
            'items' => implode("\n\n", $blocks),
            'items_count' => (string)count($items),
            'total' => $money($total),
            'total_number' => $num($total),
            'date' => date('d.m.Y'),
            'datetime' => date('d.m.Y H:i'),
            'items_titles' => implode(', ', array_map(static fn(array $i): string => (string)$i['title'], $items)),
            'delivery_count' => (string)count(array_filter($items, static fn(array $i): bool => !empty($i['delivery_included']))) ?: '',
        ]);
    }

    /** @param array<string,mixed> $params */
    private static function describe(string $module, array $params, string $format): string
    {
        $parts = [];
        if ($format !== '') $parts[] = 'Формат: ' . $format;
        foreach (self::DESCRIPTION[$module] ?? [] as [$key, $label]) {
            $value = $params[$key] ?? null;
            if ($key === 'cover_paper' && array_key_exists('has_cover', $params) && !$params['has_cover']) continue;
            $text = self::valueText($value);
            if ($text !== '') $parts[] = $label . ': ' . $text;
        }
        return implode('; ', $parts);
    }

    private static function valueText(mixed $value): string
    {
        if (is_array($value)) {
            $out = [];
            foreach ($value as $entry) {
                if (is_array($entry)) {
                    $name = (string)($entry['name'] ?? '');
                    $count = (int)($entry['count'] ?? 1);
                    if ($name !== '') $out[] = $name . ($count > 1 ? ' × ' . $count : '');
                } elseif (is_scalar($entry) && (string)$entry !== '') {
                    $out[] = (string)$entry;
                }
            }
            return implode(', ', $out);
        }
        return is_scalar($value) ? trim((string)$value) : '';
    }

    /**
     * Snapshot of the calculator form, used only to refill the form when a position is edited.
     * Prices never come from it: every price is recalculated from "params" on the server.
     *
     * @return list<array{0:string,1:string|bool}>|null
     */
    private static function cleanForm(mixed $raw): ?array
    {
        if (!is_array($raw) || !array_is_list($raw) || count($raw) > 300) return null;
        $out = [];
        foreach ($raw as $pair) {
            if (!is_array($pair) || count($pair) !== 2 || !is_string($pair[0] ?? null)) return null;
            $value = $pair[1];
            if (is_bool($value)) $out[] = [mb_substr($pair[0], 0, 200), $value];
            elseif (is_string($value) || is_int($value) || is_float($value)) $out[] = [mb_substr($pair[0], 0, 200), mb_substr((string)$value, 0, 500)];
            else return null;
        }
        return $out;
    }

    private static function cleanText(string $value, int $max): string
    {
        $clean = preg_replace('/[\p{C}]+/u', ' ', $value);
        return mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$clean) ?? ''), 0, $max);
    }

    private static function requestKey(mixed $raw): ?string
    {
        return is_string($raw) && preg_match('/^[A-Za-z0-9\-]{8,36}$/', $raw) ? $raw : null;
    }

    private static function json(mixed $value): string
    {
        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    /** @return array<string,mixed>|null */
    private function findByKey(PDO $pdo, string $table, string $key): ?array
    {
        $stmt = $pdo->prepare("SELECT `id`,`created_at`,`selling_price`,`version_no` FROM `{$table}` WHERE `request_key`=? LIMIT 1");
        $stmt->execute([$key]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ? $this->savedView((int)$row['id'], (string)$row['created_at'], true, (float)$row['selling_price'], (int)$row['version_no']) : null;
    }

    /** @return array<string,mixed> */
    private function savedView(int $id, string $createdAt, bool $reused, float $total, int $versionNo): array
    {
        return ['id' => $id, 'number' => HistoryService::number($id), 'created_at' => $createdAt, 'reused' => $reused, 'total' => $total, 'version_no' => $versionNo];
    }
}
