<?php
declare(strict_types=1);

namespace CalcV2\Configuration;

use CalcV2\Calculation\Digital\NotepadCalculator;
use CalcV2\Calculation\Digital\ProductionTimes;
use CalcV2\Calculation\Digital\SheetOptions;
use CalcV2\Calculation\ProposalService;
use CalcV2\Calculation\SystemSettings;
use CalcV2\Database;
use RuntimeException;

/**
 * Редакции прайса и их документы (config_versions / config_documents): чтение с нормализацией,
 * сохранение с проверкой checksum, сравнение редакций и публичные части для менеджера.
 */
final class ConfigRepository
{
    /** Названия разделов прайса для описания изменений. */
    public const SCOPE_LABELS = [
        'digital' => 'Цифровая печать',
        'wideformat' => 'Широкоформатная печать',
        'system' => 'Настройки системы',
        'module_catalog' => 'Модули',
        'copy_templates' => 'Шаблоны копирования',
        'laser' => 'Лазерная гравировка',
    ];

    /** Опубликованная редакция, по которой сейчас идут расчёты. */
    public function activeVersion(): ?array
    {
        return $this->latestVersion('published');
    }

    public function draftVersion(): ?array
    {
        return $this->latestVersion('draft');
    }

    private function latestVersion(string $status): ?array
    {
        $table = Database::table('config_versions');
        $stmt = Database::connection()->prepare("SELECT * FROM `{$table}` WHERE `status`=? ORDER BY `version_no` DESC LIMIT 1");
        $stmt->execute([$status]);
        return $stmt->fetch() ?: null;
    }

    /** Номер следующей редакции. */
    public function nextVersionNo(): int
    {
        $table = Database::table('config_versions');
        return (int)Database::connection()->query("SELECT COALESCE(MAX(`version_no`),0)+1 FROM `{$table}`")->fetchColumn();
    }

    public function versions(): array
    {
        $pdo = Database::connection();
        $table = Database::table('config_versions');
        return $pdo->query("SELECT `id`,`version_no`,`status`,`parent_version_id`,`note`,`created_at`,`published_at` FROM `{$table}` ORDER BY `version_no` DESC")->fetchAll();
    }

    /** @var array<string,array<string,mixed>> Нормализованные документы текущего запроса; ключ включает checksum. */
    private static array $documentCache = [];

    public function document(int $versionId, string $scope): array
    {
        if (!preg_match('/^[a-z0-9_]+$/i', $scope)) {
            throw new RuntimeException('Некорректный scope конфигурации.');
        }
        $pdo = Database::connection();
        $table = Database::table('config_documents');
        $stmt = $pdo->prepare("SELECT `data_json`, `checksum`, `updated_at` FROM `{$table}` WHERE `version_id`=? AND `scope`=? LIMIT 1");
        $stmt->execute([$versionId, $scope]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Документ конфигурации не найден.');
        }
        $cacheKey = $versionId . '|' . $scope . '|' . $row['checksum'];
        if (isset(self::$documentCache[$cacheKey])) {
            return self::$documentCache[$cacheKey];
        }
        $data = json_decode((string)$row['data_json'], true, 512, JSON_THROW_ON_ERROR);
        // Чтение не пишет в БД: нормализованная форма сохраняется при следующем сохранении документа.
        return self::$documentCache[$cacheKey] = [
            'scope' => $scope,
            'data' => $this->normalizeScope($versionId, $scope, $data),
            'checksum' => $row['checksum'],
            'updated_at' => $row['updated_at'],
        ];
    }

    /**
     * Приводит документ к текущему формату (одинаково при чтении и перед сохранением):
     * digital — служебные поля бумаги и сроков, system — перенос налога и доп. услуг,
     * copy_templates — обязательные шаблоны.
     *
     * @param array<string,mixed> $data
     * @return array<string,mixed>
     */
    private function normalizeScope(int $versionId, string $scope, array $data): array
    {
        return match ($scope) {
            'digital' => self::normalizeDigital($data),
            'system' => SystemSettings::normalize($data, $this->legacyDigital($versionId, $data)),
            'copy_templates' => $this->normalizeCopyTemplates($data),
            default => $data,
        };
    }

    /**
     * Прайс цифровой печати в текущем формате: группы и плотность бумаги, прямые цены печати,
     * правила сроков. Так же нормализуется импортируемый файл.
     *
     * @param array<string,mixed> $data
     * @return array<string,mixed>
     */
    public static function normalizeDigital(array $data): array
    {
        $data = SheetOptions::normalize($data);
        $data['NOTEPAD_OPTIONS'] = NotepadCalculator::paperOptions($data);
        $data['PRODUCTION_TIMES'] = ProductionTimes::rules($data);
        return $data;
    }

    /**
     * Прайс цифровой печати той же редакции — источник для переноса налога и доп. услуг
     * в «Настройки системы», пока в документе «system» их ещё нет. Иначе не читается.
     *
     * @param array<string,mixed> $system
     * @return array<string,mixed>|null
     */
    private function legacyDigital(int $versionId, array $system): ?array
    {
        if (is_array($system['taxes'] ?? null) && array_key_exists('rate', $system['taxes']) && is_array($system['extra_services'] ?? null)) {
            return null;
        }
        try {
            $data = $this->document($versionId, 'digital')['data'] ?? null;
            return is_array($data) ? $data : null;
        } catch (\Throwable) {
            return null;
        }
    }

    public function scopes(int $versionId): array
    {
        $pdo = Database::connection();
        $table = Database::table('config_documents');
        $stmt = $pdo->prepare("SELECT `scope`,`checksum`,`updated_at` FROM `{$table}` WHERE `version_id`=? ORDER BY `scope`");
        $stmt->execute([$versionId]);
        return $stmt->fetchAll();
    }

    public function publicModuleCatalog(): array
    {
        $active = $this->activeVersion();
        if (!$active) {
            return self::withBuiltInModules([]);
        }
        return self::withBuiltInModules($this->document((int)$active['id'], 'module_catalog')['data']);
    }

    /**
     * Гарантирует присутствие встроенных модулей (например, лазерной гравировки) в
     * каталоге, даже если опубликованный документ был создан до их появления. Так
     * модуль виден в меню на уже установленных сайтах без ручной миграции каталога.
     */
    public static function withBuiltInModules(array $catalog): array
    {
        $groups = is_array($catalog['groups'] ?? null) ? $catalog['groups'] : [];
        $hasModule = static function (string $id) use ($groups): bool {
            foreach ($groups as $group) {
                foreach ((array)($group['modules'] ?? []) as $module) {
                    if (is_array($module) && (string)($module['id'] ?? '') === $id) return true;
                }
            }
            return false;
        };
        if (!$hasModule('laser')) {
            $groups[] = [
                'id' => 'laser',
                'title' => 'Лазерная гравировка',
                'modules' => [['id' => 'laser', 'title' => 'Гравировка', 'status' => 'active']],
            ];
        }
        $catalog['groups'] = $groups;
        return $catalog;
    }

    public function publicCopyTemplates(bool $includeInternal = false): array
    {
        $active = $this->activeVersion();
        if (!$active) {
            return ['version' => 2, 'modules' => []];
        }
        try {
            $data = $this->document((int)$active['id'], 'copy_templates')['data'];
            if (!$includeInternal && is_array($data['modules'] ?? null)) {
                foreach ($data['modules'] as &$module) {
                    if (!is_array($module)) {
                        continue;
                    }
                    $module['templates'] = array_values(array_filter(
                        is_array($module['templates'] ?? null) ? $module['templates'] : [],
                        static fn(array $template): bool => (($template['purpose'] ?? 'client') !== 'supplier')
                    ));
                    unset($module['supplier_default']);
                }
                unset($module);
            }
            return $data;
        } catch (\Throwable) {
            return ['version' => 2, 'modules' => []];
        }
    }

    public function saveDocument(int $versionId, string $scope, array $data, string $expectedChecksum, bool $apply = false): array
    {
        $pdo = Database::connection();
        $data = $this->normalizeScope($versionId, $scope, $data);
        if ($scope === 'digital') {
            SheetOptions::validate($data);
        }
        if ($scope === 'wideformat') {
            WideformatValidator::validate($data);
            $days = [];
            foreach ($data['suppliers'] ?? [] as $supplier) $days[] = $supplier['default_lead_time_days'] ?? null;
            foreach ($data['modules'] ?? [] as $module) {
                foreach ($module['materials'] ?? [] as $material) {
                    foreach ($material['offers'] ?? [] as $offer) $days[] = $offer['print']['lead_time_days'] ?? null;
                }
            }
            foreach ($days as $value) {
                if ($value !== null && (!is_numeric($value) || $value < 0)) throw new RuntimeException('Срок поставщика должен быть числом не меньше нуля.');
            }
        }
        if ($scope === 'system') {
            SystemSettings::validate($data);
        }

        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
        $checksum = hash('sha256', $json);
        $table = Database::table('config_documents');
        $versions = Database::table('config_versions');
        $pdo->beginTransaction();
        try {
            if ($apply) {
                $active = $pdo->query("SELECT id,version_no FROM `{$versions}` WHERE status='published' ORDER BY version_no DESC LIMIT 1 FOR UPDATE")->fetch();
                if (!$active || $this->draftVersion()) throw new RuntimeException('Сначала завершите существующий черновик в разделе «Версии».');
                $versionId = (int)$active['id'];
            }
            $lock = $pdo->prepare("SELECT status FROM `{$versions}` WHERE id=? FOR UPDATE");
            $lock->execute([$versionId]);
            if ($lock->fetchColumn() !== ($apply ? 'published' : 'draft')) {
                throw new RuntimeException('Редактировать можно только черновик.');
            }
            $current = $this->document($versionId, $scope);
            if (!hash_equals($current['checksum'], $expectedChecksum)) {
                $changes = [];
                $this->diffValue($current['data'], $data, '', $scope, $changes);
                $pdo->rollBack();
                return ['conflict' => true, 'changes' => $changes];
            }
            if ($apply) {
                $next = $this->nextVersionNo();
                $insert = $pdo->prepare("INSERT INTO `{$versions}` (version_no,status,parent_version_id,note,created_at,published_at) VALUES (?,'published',?,?,NOW(),NOW())");
                $changes = [];
                $this->diffValue($current['data'], $data, '', $scope, $changes);
                $insert->execute([$next,$versionId,self::describeChanges($changes, 'Сохранение настроек')]);
                $newId = (int)$pdo->lastInsertId();
                $this->cloneDocuments($versionId, $newId);
                $pdo->prepare("UPDATE `{$versions}` SET status='archived' WHERE id=?")->execute([$versionId]);
                $versionId = $newId;
            }
            $stmt = $pdo->prepare("UPDATE `{$table}` SET data_json=?, checksum=?, updated_at=NOW() WHERE version_id=? AND scope=?");
            $stmt->execute([$json, $checksum, $versionId, $scope]);
            $pdo->commit();
            return ['checksum' => $checksum, 'version_id' => $versionId];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    /** Названия полей для комментария редакции (ищутся с конца пути). */
    private const CHANGE_FIELD_LABELS = [
        'lead_time_days' => 'срок изготовления, дн.',
        'default_lead_time_days' => 'срок по умолчанию, дн.',
        'price_m2' => 'цена за м²',
        'waste_price_m2' => 'цена отхода за м²',
        'waste_price_m2_by_quality' => 'цена отхода за м²',
        'price_by_supplier' => 'тариф поставщика',
        'price' => 'цена',
        'cost' => 'себестоимость',
        'markup' => 'наценка',
        'assemblyMarkup' => 'наценка за сборку',
        'TAX_RATE' => 'налог',
        'tax_rate' => 'налог',
        'margin_percent' => 'маржа, %',
        'engrave_markup_percent' => 'наценка гравировки, %',
        'waste_percent' => 'отходы, %',
        'priority' => 'приоритет',
        'priority_by_module' => 'приоритет в модуле',
        'enabled' => 'доступность в расчётах',
        'name' => 'название',
        'short_name' => 'короткое название',
        'title' => 'название',
        'comment' => 'комментарий',
        'side_margin_mm' => 'поля, мм',
        'roll_widths' => 'ширины рулонов',
        'min_quantity' => 'минимальный тираж',
        'minQuantity' => 'минимальный тираж',
        'purchaseStep' => 'кратность закупки',
        'quantityPerCalendar' => 'количество на календарь',
        'piecesPerSheet' => 'изделий на SRA3',
        'pieces' => 'изделий в наборе',
        'sortOrder' => 'порядок',
        'max' => 'порог суммы',
        'round_step' => 'шаг округления',
        'cost_round_step' => 'округление себестоимости',
        'selling_round_step' => 'округление цены',
        'hourly_rate' => 'ставка в час',
        'base_fee' => 'базовая плата',
        'min_order' => 'минимальный заказ',
        'sheet_price' => 'цена листа',
        'rate' => 'курс',
        'width' => 'ширина',
        'height' => 'высота',
        'bleed' => 'вылеты',
        'allowedPaperTypes' => 'доступная бумага',
        'coverPaperTypes' => 'бумага обложки и подложки',
        'blockPaperTypes' => 'бумага блока',
        'defaultPaperType' => 'бумага по умолчанию',
    ];

    /** Значения-доли (0.15), которые в комментарии показываются в процентах. */
    private const CHANGE_RATIO_FIELDS = ['markup', 'assemblyMarkup', 'TAX_RATE', 'tax_rate'];

    /** Разделы и группы, которые стоит указывать в начале правки («Календари — …»). */
    private const CHANGE_CONTEXT_LABELS = [
        'CALENDAR' => 'Календари', 'NOTEPAD_OPTIONS' => 'Блокноты', 'PAPER_TYPES' => 'Бумага', 'PRODUCT_FORMATS' => 'Форматы', 'POST_PROCESSING' => 'Постпечатная обработка',
        'LOGISTICS' => 'Доп. услуги', 'SERVICES' => 'Услуги', 'PRINT_PRICES' => 'Цветная печать', 'PRINT_COEFFICIENTS' => 'Коэффициенты печати',
        'MARKUP_THRESHOLDS' => 'Градации наценки', 'markup_thresholds' => 'Градации наценки', 'suppliers' => 'Поставщики', 'operations' => 'Операции',
        'price_profiles' => 'Профили цен', 'calculation' => 'Общие расчёты', 'standardBlocks' => 'Готовые блоки', 'individualBlocks' => 'Индивидуальные блоки',
        'components' => 'Комплектующие', 'cursor' => 'Курсор', 'spring' => 'Пружина', 'eyelet' => 'Люверс', 'rigel' => 'Ригель',
    ];

    /** Группы, где следующий сегмент пути — название позиции (бумага, формат, услуга). */
    private const CHANGE_NAMED_CONTAINERS = ['PAPER_TYPES', 'PRODUCT_FORMATS', 'POST_PROCESSING', 'LOGISTICS', 'SERVICES'];

    /** Короткое описание изменений: «раздел: что менялось было → стало», одинаковые правки сгруппированы. */
    public static function describeChanges(array $changes, string $empty = '', int $maxLength = 500): string
    {
        if (!$changes) return $empty;
        $groups = [];
        foreach ($changes as $change) {
            $scope = self::SCOPE_LABELS[$change['scope'] ?? ''] ?? (string)($change['scope'] ?? '');
            $type = (string)($change['type'] ?? 'changed');
            $segments = array_values(array_filter(
                explode('.', preg_replace('/\[\d+\]/', '', (string)($change['path'] ?? '')) ?? ''),
                static fn(string $x): bool => $x !== '' && $x !== 'root'
            ));
            $fieldAt = null;
            for ($i = count($segments) - 1; $i >= 0; $i--) {
                if (isset(self::CHANGE_FIELD_LABELS[$segments[$i]])) { $fieldAt = $i; break; }
            }
            $field = $fieldAt !== null ? self::CHANGE_FIELD_LABELS[$segments[$fieldAt]] : ($segments ? end($segments) : 'настройки');
            $fieldKey = $fieldAt !== null ? $segments[$fieldAt] : '';
            $before = $fieldAt ?? count($segments);
            $context = '';
            $item = '';
            for ($i = $before - 1; $i >= 0; $i--) {
                if (isset(self::CHANGE_CONTEXT_LABELS[$segments[$i]])) {
                    $context = self::CHANGE_CONTEXT_LABELS[$segments[$i]];
                    if (in_array($segments[$i], self::CHANGE_NAMED_CONTAINERS, true) && isset($segments[$i + 1]) && $i + 1 < $before) {
                        $item = $segments[$i + 1];
                    }
                    break;
                }
            }
            $ratio = in_array($fieldKey, self::CHANGE_RATIO_FIELDS, true);
            $format = static function (mixed $value) use ($ratio): string {
                if ($value === null) return '—';
                if (is_bool($value)) return $value ? 'да' : 'нет';
                if ($ratio && is_numeric($value)) return rtrim(rtrim(number_format((float)$value * 100, 2, '.', ''), '0'), '.') . '%';
                $text = is_scalar($value) ? (string)$value : json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                $text = trim((string)preg_replace('/\s+/u', ' ', (string)$text));
                return mb_strlen($text) > 30 ? mb_substr($text, 0, 29) . '…' : $text;
            };
            $key = $scope . "\0" . $type . "\0" . $context . "\0" . $field;
            $groups[$key] ??= ['scope' => $scope, 'type' => $type, 'context' => $context, 'field' => $field, 'count' => 0, 'pairs' => [], 'items' => []];
            $groups[$key]['count']++;
            $groups[$key]['pairs'][$format($change['before'] ?? null) . ' → ' . $format($change['after'] ?? null)] = true;
            if ($item !== '') $groups[$key]['items'][$item] = true;
        }
        $parts = [];
        foreach ($groups as $g) {
            $what = ($g['context'] !== '' ? $g['context'] . ' — ' : '') . $g['field'];
            $text = $g['scope'] . ': ';
            if ($g['type'] === 'added') $text .= 'добавлено — ' . $what;
            elseif ($g['type'] === 'removed') $text .= 'удалено — ' . $what;
            elseif (count($g['pairs']) === 1) $text .= $what . ' ' . array_key_first($g['pairs']);
            else $text .= $what;
            $names = array_keys($g['items']);
            if ($names && count($names) <= 3 && count($names) === $g['count']) $text .= ' («' . implode('», «', $names) . '»)';
            elseif ($g['count'] > 1) $text .= ' (' . $g['count'] . ' поз.)';
            $parts[] = $text;
        }
        $total = count($parts);
        $result = '';
        foreach ($parts as $i => $line) {
            $candidate = $result === '' ? $line : $result . '; ' . $line;
            $rest = $total - $i - 1;
            $tail = $rest > 0 ? ' (и ещё ' . $rest . ')' : '';
            if (mb_strlen($candidate . $tail) <= $maxLength) { $result = $candidate; continue; }
            $more = ' (и ещё ' . ($total - $i) . ')';
            if ($result === '') return mb_substr($line, 0, max(1, $maxLength - mb_strlen($more) - 1)) . '…' . $more;
            return $result . $more;
        }
        return $result;
    }

    public function cloneDocuments(int $sourceVersionId, int $targetVersionId): void
    {
        $pdo = Database::connection();
        $table = Database::table('config_documents');
        $stmt = $pdo->prepare("INSERT INTO `{$table}` (`version_id`,`scope`,`data_json`,`checksum`,`updated_at`)
            SELECT ?,`scope`,`data_json`,`checksum`,NOW() FROM `{$table}` WHERE `version_id`=?");
        $stmt->execute([$targetVersionId, $sourceVersionId]);
    }
    public function diffVersions(int $baseVersionId, int $targetVersionId): array
    {
        $scopes = [];
        foreach ([$baseVersionId, $targetVersionId] as $versionId) {
            foreach ($this->scopes($versionId) as $row) {
                $scopes[(string)$row['scope']] = true;
            }
        }

        $changes = [];
        foreach (array_keys($scopes) as $scope) {
            $before = null;
            $after = null;
            try { $before = $this->document($baseVersionId, $scope)['data']; } catch (\Throwable) {}
            try { $after = $this->document($targetVersionId, $scope)['data']; } catch (\Throwable) {}
            $this->diffValue($before, $after, '', $scope, $changes);
        }

        return ['count' => count($changes), 'changes' => $changes];
    }

    public function normalizeCopyTemplates(array $data): array
    {
        $data['version'] = max(2, (int)($data['version'] ?? 1));
        $data['modules'] = is_array($data['modules'] ?? null) ? $data['modules'] : [];
        $rollPrint = [
            'name' => 'Для закупки / поставщика',
            'template' => "{title}: {material}, {size}, {quantity}\nПоставщик: {supplier}\nКачество: {quality}\n{cost_details}\nИтого: {cost_total}",
        ];
        $supplierTemplates = [
            'sheet' => [
                'name' => 'Для закупки / производства',
                'template' => "{title}: {format}, {quantity}\n{cost_details}\nИтого: {cost_total}",
            ],
            'notepad' => [
                'name' => 'Для закупки / производства',
                'template' => "{title} {format}, {quantity}\n{cover}\n{block}\n{binding}\n{cost_details}\nИтого: {cost_total}",
            ],
            'brochure' => [
                'name' => 'Для закупки / производства',
                'template' => "{title}: {format}, {quantity}\nВсего полос: {total_pages}\n{block}\n{cover}\n{binding}\n{cost_details}\nИтого: {cost_total}",
            ],
            'calendar' => [
                'name' => 'Для закупки / производства',
                'template' => "{title}, {quantity}\n{details}\n{cost_details}\nИтого: {cost_total}",
            ],
            'film' => $rollPrint,
            'banner' => $rollPrint,
            'other' => $rollPrint,
            'stickers' => [
                'name' => 'Для закупки / поставщика',
                'template' => "{title}: {sticker_size}, {area}\nПоставщик: {supplier}\n{cost_details}\nИтого: {cost_total}",
            ],
        ];
        // Предложение и сравнение тиражей: шаблоны добавляются, если их ещё нет.
        $extra = [
            'proposal' => ['title' => 'Предложение', 'template' => ProposalService::DEFAULT_TEMPLATE, 'item_template' => ProposalService::DEFAULT_ITEM_TEMPLATE],
            'compare' => ['title' => 'Сравнение тиражей', 'template' => "Сравнение тиражей: {title}\n{params}\n\n{variants}\n\nВарианты — альтернативы: выберите один тираж, стоимости не суммируются.", 'item_template' => '{quantity} — {total} ({unit_price} за шт.){notes}'],
        ];
        foreach ($extra as $id => $def) {
            if (!isset($data['modules'][$id]) || !is_array($data['modules'][$id])) {
                $data['modules'][$id] = ['title' => $def['title'], 'default' => 'default', 'templates' => [[
                    'id' => 'default', 'name' => 'Для клиента', 'purpose' => 'client', 'enabled' => true, 'show_in_calculator' => true,
                    'template' => $def['template'], 'item_template' => $def['item_template'],
                ]]];
            } else {
                foreach ($data['modules'][$id]['templates'] ?? [] as $i => $t) {
                    if (is_array($t) && trim((string)($t['item_template'] ?? '')) === '') $data['modules'][$id]['templates'][$i]['item_template'] = $def['item_template'];
                }
            }
        }
        // Лазерная гравировка — собственное производство (без поставщика): гарантируем
        // клиентский шаблон, чтобы копирование работало и на установках без него в прайсе.
        $laser = is_array($data['modules']['laser'] ?? null) ? $data['modules']['laser'] : null;
        $laserHasClient = $laser && array_filter(
            is_array($laser['templates'] ?? null) ? $laser['templates'] : [],
            static fn($t): bool => is_array($t) && (($t['purpose'] ?? 'client') !== 'supplier')
        );
        if (!$laserHasClient) {
            $templates = ($laser && is_array($laser['templates'] ?? null)) ? array_values(array_filter($laser['templates'], 'is_array')) : [];
            array_unshift($templates, [
                'id' => 'client', 'name' => 'Для клиента', 'purpose' => 'client', 'enabled' => true, 'show_in_calculator' => true,
                'template' => "{title}\nМатериал: {material}\nРазмер: {size}\nЗаполнение: {fill}\nТираж: {quantity}\n{frame}\n\nСтоимость: {total}\nЦена за шт.: {unit_price}",
            ]);
            $data['modules']['laser'] = [
                'title' => (string)($laser['title'] ?? 'Лазерная гравировка'),
                'default' => 'client',
                'templates' => $templates,
            ];
        }

        foreach ($data['modules'] as $moduleId => &$module) {
            if (!is_array($module)) {
                $module = [];
            }
            $module['templates'] = is_array($module['templates'] ?? null) ? $module['templates'] : [];
            foreach ($module['templates'] as &$template) {
                if (!is_array($template)) {
                    $template = [];
                }
                $template['purpose'] = (($template['purpose'] ?? 'client') === 'supplier') ? 'supplier' : 'client';
                if (!array_key_exists('show_in_calculator', $template)) {
                    $template['show_in_calculator'] = true;
                }
            }
            unset($template);
            $supplierIds = array_values(array_filter(array_map(
                static fn(array $template): ?string => (($template['purpose'] ?? 'client') === 'supplier') ? (string)($template['id'] ?? '') : null,
                $module['templates']
            )));
            if ($supplierIds === [] && isset($supplierTemplates[$moduleId])) {
                $id = 'supplier';
                $module['templates'][] = [
                    'id' => $id,
                    'name' => $supplierTemplates[$moduleId]['name'],
                    'purpose' => 'supplier',
                    'enabled' => true,
                    'show_in_calculator' => true,
                    'template' => $supplierTemplates[$moduleId]['template'],
                ];
                $supplierIds[] = $id;
            }
            if (empty($module['supplier_default']) && $supplierIds !== []) {
                $module['supplier_default'] = $supplierIds[0];
            }
            // Keep only the chosen effective template for each purpose.
            // Preserve selected text, including a custom main template.
            $keep = [];
            foreach (['client', 'supplier'] as $purpose) {
                $key = $purpose === 'supplier' ? 'supplier_default' : 'default';
                $candidates = array_values(array_filter($module['templates'], static fn(array $t): bool => ($t['purpose'] ?? 'client') === $purpose));
                if (!$candidates) continue;
                $chosen = null;
                foreach ($candidates as $candidate) {
                    if (($candidate['id'] ?? '') === ($module[$key] ?? '')) { $chosen = $candidate; break; }
                }
                if ($chosen === null) {
                    foreach ($candidates as $candidate) {
                        if (($candidate['enabled'] ?? true) !== false) { $chosen = $candidate; break; }
                    }
                }
                $chosen ??= $candidates[0];
                $chosen['purpose'] = $purpose;
                $chosen['enabled'] = true;
                $chosen['show_in_calculator'] = true;
                $keep[] = $chosen;
                $module[$key] = (string)($chosen['id'] ?? $purpose);
            }
            $module['templates'] = $keep;
        }
        unset($module);
        return $data;
    }

    private function diffValue(mixed $before, mixed $after, string $path, string $scope, array &$changes): void
    {
        if (is_array($before) && is_array($after)) {
            $beforeList = array_is_list($before);
            $afterList = array_is_list($after);
            if ($beforeList !== $afterList) {
                $changes[] = ['scope' => $scope,'path' => $path ?: 'root','type' => 'changed','before' => $before,'after' => $after];
                return;
            }
            $keys = array_values(array_unique(array_merge(array_keys($before), array_keys($after))));
            foreach ($keys as $key) {
                $hasBefore = array_key_exists($key, $before);
                $hasAfter = array_key_exists($key, $after);
                $nextPath = $beforeList
                    ? ($path . '[' . $key . ']')
                    : ($path === '' ? (string)$key : $path . '.' . $key);
                if (!$hasBefore) {
                    $changes[] = ['scope' => $scope,'path' => $nextPath,'type' => 'added','before' => null,'after' => $after[$key]];
                } elseif (!$hasAfter) {
                    $changes[] = ['scope' => $scope,'path' => $nextPath,'type' => 'removed','before' => $before[$key],'after' => null];
                } else {
                    $this->diffValue($before[$key], $after[$key], $nextPath, $scope, $changes);
                }
            }
            return;
        }
        if ($before !== $after) {
            $changes[] = ['scope' => $scope,'path' => $path ?: 'root','type' => 'changed','before' => $before,'after' => $after];
        }
    }

}
