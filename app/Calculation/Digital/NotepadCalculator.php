<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

require_once __DIR__ . '/../ExtraServices.php';

use CalcV2\Calculation\ExtraServices;
use RuntimeException;
use CalcV2\Calculation\MarkupPolicy;

require_once __DIR__ . '/../MarkupPolicy.php';

require_once __DIR__ . '/ProductionTimes.php';
require_once __DIR__ . '/PrintTiers.php';

final class NotepadCalculator
{
    /** @var array<string,mixed> */
    private array $config;

    /** @param array<string,mixed> $config */
    public function __construct(array $config)
    {
        $this->config = $config;
    }

    /** @return array<string,mixed> */
    public function meta(): array
    {
        $formats = [];
        $formatIndex = 0;
        foreach ($this->productFormats() as $name => $row) {
            if (!$this->supportsModule((array)$row, 'notepad')) {
                continue;
            }
            $formats[] = [
                'id' => (string)$name,
                'label' => (string)$name,
                'width' => $row['width'] ?? null,
                'height' => $row['height'] ?? null,
                'pieces' => $row['pieces'] ?? null,
                '_sort_order' => $this->formatSortOrder((string)$name, (array)$row, $formatIndex++),
                'custom' => (string)$name === 'Кастомный',
            ];
        }


        usort($formats, static fn(array $a, array $b): int => ((int)$a['_sort_order']) <=> ((int)$b['_sort_order']));
        foreach ($formats as &$formatRow) {
            unset($formatRow['_sort_order']);
        }
        unset($formatRow);

        $paperPrices = (array)($this->config['PAPER_TYPES'] ?? []);
        $coverPreferred = ['Мелованная 300г', 'DNS 300г', 'Пёрл', 'Тачкавер', 'Лён', 'Крафт'];
        $blockPreferred = ['Офсетная 80г', 'Мелованная 115г', 'Мелованная 150г', 'ColorCopy 160г'];
        // Legacy содержит «Тачкавер», но цены с таким ключом в CONFIG нет.
        // В V2 не отдаём бумагу без цены, чтобы не получить нулевую себестоимость.
        $coverPapers = array_values(array_filter($coverPreferred, static fn(string $name): bool => array_key_exists($name, $paperPrices)));
        $blockPapers = array_values(array_filter($blockPreferred, static fn(string $name): bool => array_key_exists($name, $paperPrices)));

        $printTypes = [];
        foreach (array_keys((array)($this->config['PRINT_PRICES'] ?? [])) as $type) {
            $printTypes[(string)$type] = true;
        }
        foreach (array_keys((array)($this->config['PRINT_COEFFICIENTS'] ?? [])) as $type) {
            $printTypes[(string)$type] = true;
        }

        $laminations = [];
        $bindings = [];
        $services = [];
        foreach ($this->postProcessing() as $name => $row) {
            if (!$this->supportsModule((array)$row, 'notepad')) {
                continue;
            }
            $entry = [
                'id' => (string)$name,
                'label' => (string)$name,
                'type' => (string)($row['type'] ?? 'fixed'),
                'group' => $row['group'] ?? null,
                'unit' => (string)($row['unit'] ?? 'шт'),
                'default_count' => (int)($row['defaultPerPiece'] ?? $row['defaultCorners'] ?? 1),
            ];
            if (($row['group'] ?? null) === 'lamination' || str_contains((string)$name, 'Ламинация')) {
                $laminations[] = $entry;
            } elseif (str_contains((string)$name, 'Пружина')) {
                $bindings[] = $entry;
            } else {
                $services[] = $entry;
            }
        }

        return [
            'module' => 'notepad',
            'title' => 'Блокноты',
            'formats' => $formats,
            'cover_papers' => $coverPapers,
            'block_papers' => $blockPapers,
            'print_types' => array_values(array_keys($printTypes)),
            'laminations' => $laminations,
            'bindings' => $bindings,
            'services' => $services,
            'logistics' => ExtraServices::meta($this->config, 'notepad'),
            'orientations' => [
                ['id' => 'long', 'label' => 'По длинной стороне'],
                ['id' => 'short', 'label' => 'По короткой стороне'],
            ],
            'defaults' => [
                'format' => 'A5',
                'quantity' => 1,
                'pages' => 50,
                'cover_paper' => 'Мелованная 300г',
                'cover_print' => '4+0',
                'block_paper' => 'Офсетная 80г',
                'block_print' => '1+0',
                'binding' => 'Пружина металлическая',
                'orientation' => 'long',
            ],
            'printable_area' => (array)($this->config['PRINTABLE_AREA'] ?? []),
            'rounding_step' => 50,
        ];
    }

    /**
     * @param array<string,mixed> $input
     * @return array<string,mixed>
     */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $n = $this->normalize($input, $isAdmin);
        $layout = $this->layout($n['format'], $n['width'], $n['height']);
        $pieces = max(1, (int)$layout['pieces']);
        $quantity = $n['quantity'];

        // Legacy-логика: 2 отдельные страницы (обложка + подложка), плюс блок
        // считается по введённому количеству листов без вычитания этих двух страниц.
        $coverItems = 2 * $quantity;
        $coverSheets = (int)ceil($coverItems / $pieces);
        $blockItems = $n['pages'] * $quantity;
        $blockSheets = (int)ceil($blockItems / $pieces);
        $totalSheets = $coverSheets + $blockSheets;

        $coverPaperPrice = $this->paperPrice($n['cover_paper']);
        $blockPaperPrice = $this->paperPrice($n['block_paper']);
        $coverPaperCost = $coverPaperPrice * $coverSheets;
        $blockPaperCost = $blockPaperPrice * $blockSheets;

        // В старом notepad-module ценовой диапазон для цветной печати определяется
        // по ОБЩЕМУ листажу обложки и блока. Для коэффициентных типов сохраняем
        // фактическую legacy-формулу этого модуля, чтобы перенос был воспроизводимым.
        $coverPrint = $this->legacyPrintDetails($n['cover_print'], $coverSheets, $totalSheets);
        $blockPrint = $this->legacyPrintDetails($n['block_print'], $blockSheets, $totalSheets);
        $coverPrintCost = (float)$coverPrint['total_cost'];
        $blockPrintCost = (float)$blockPrint['total_cost'];

        $coverLamination = null;
        $coverLaminationCost = 0.0;
        if ($n['cover_lamination'] !== '') {
            $row = $this->postProcessing()[$n['cover_lamination']] ?? null;
            if (!is_array($row)) {
                throw new RuntimeException('Ламинация обложки не найдена.');
            }
            $price = max(0.0, (float)($row['price'] ?? 0));
            $coverLaminationCost = $price * $coverSheets;
            $coverLamination = [
                'name' => $n['cover_lamination'],
                'sheets' => $coverSheets,
                'price_per_sheet' => $price,
                'cost' => $coverLaminationCost,
                'description' => "{$coverSheets} лист. × {$price} ₽",
            ];
        }

        $bindingRow = $this->postProcessing()[$n['binding']] ?? null;
        if (!is_array($bindingRow)) {
            throw new RuntimeException('Пружина не найдена.');
        }
        $bindingPrice = max(0.0, (float)($bindingRow['price'] ?? 0));
        $bindingCost = $bindingPrice * $quantity;
        $binding = [
            'name' => $n['binding'],
            'quantity' => $quantity,
            'price_per_piece' => $bindingPrice,
            'cost' => $bindingCost,
            'description' => "{$quantity} шт. × {$bindingPrice} ₽",
        ];

        $serviceItems = [];
        $postProcessingCost = 0.0;
        foreach ($n['post_processing'] as $name) {
            $item = $this->notepadServiceCost($name, $quantity, $totalSheets);
            $serviceItems[] = $item;
            $postProcessingCost += (float)$item['cost'];
        }

        // Доп. услуги из «Настроек системы»: по себестоимости, без наценки, вне цены за штуку.
        [$logisticsItems, $logisticsCost] = ExtraServices::items($n['logistics'], $this->config, 'notepad', $quantity);

        $productionCost = $coverPaperCost + $coverPrintCost + $coverLaminationCost
            + $blockPaperCost + $blockPrintCost + $bindingCost + $postProcessingCost;
        $totalCost = $productionCost + $logisticsCost;

        // Для legacy-блокнотов вся производственная себестоимость участвует
        // в единой основной наценке. Отдельной 50%-ной наценки на услуги здесь нет.
        // Скидка границы диапазона печати уменьшает только цену клиенту, не себестоимость.
        $printTierDiscount = max(0.0, ($coverPrintCost - (float)($coverPrint['billed_cost'] ?? $coverPrintCost)) + ($blockPrintCost - (float)($blockPrint['billed_cost'] ?? $blockPrintCost)));
        $markupBase = $productionCost - $printTierDiscount;
        $defaultMarkupRate = $this->markupRate($markupBase);
        $appliedMarkupRate = $isAdmin && $n['main_markup_percentage'] !== null
            ? max(0.0, (float)$n['main_markup_percentage'] / 100)
            : $defaultMarkupRate;
        $markup = $markupBase * $appliedMarkupRate;
        $rawSellingPrice = $markupBase + $markup + $logisticsCost;
        $sellingPrice = $this->roundUp($rawSellingPrice, 50.0);
        $rounding = $sellingPrice - $rawSellingPrice;
        $taxRate = max(0.0, (float)($this->config['TAX_RATE'] ?? 0));
        $tax = $sellingPrice * $taxRate;
        $profit = $sellingPrice - $tax - $totalCost;
        $unitPrice = $quantity > 0 ? max(0.0, $sellingPrice - $logisticsCost) / $quantity : 0.0;

        $productionItems = $serviceItems;
        if ($coverLamination !== null) {
            $productionItems[] = ['name' => $coverLamination['name'], 'group' => 'lamination'];
        }
        $productionTime = ProductionTimes::calculate($this->config, 'notepad', $quantity, $productionItems);

        $result = [
            'module' => 'notepad',
            'title' => 'Блокноты',
            'quantity' => $quantity,
            'pages' => $n['pages'],
            'format' => [
                'id' => $n['format'],
                'label' => $layout['label'],
                'width' => $layout['width'],
                'height' => $layout['height'],
                'pieces_per_sheet' => $pieces,
                'orientation' => $layout['orientation'] ?? null,
            ],
            'sheets' => [
                'cover' => $coverSheets,
                'block' => $blockSheets,
                'total' => $totalSheets,
            ],
            'selection' => [
                'orientation' => $n['orientation'],
                'cover_paper' => $n['cover_paper'],
                'cover_print' => $n['cover_print'],
                'cover_lamination' => $n['cover_lamination'],
                'block_paper' => $n['block_paper'],
                'block_print' => $n['block_print'],
                'binding' => $n['binding'],
                'post_processing' => array_values($n['post_processing']),
                'logistics' => $n['logistics'],
            ],
            'production_time' => $productionTime,
            'selling_price' => $this->money($sellingPrice),
            'price_per_piece' => $this->money($unitPrice),
            'logistics_included' => $n['logistics'] !== [],
            'logistics_details' => array_map(fn(array $x): array => [
                'name' => $x['name'],
                'client_price' => $this->money((float)$x['cost']),
            ], $logisticsItems),
        ];

        if ($isAdmin) {
            $result['admin'] = [
                'cover' => [
                    'paper' => [
                        'items' => $coverItems,
                        'sheets' => $coverSheets,
                        'price_per_sheet' => $this->money($coverPaperPrice),
                        'cost' => $this->money($coverPaperCost),
                    ],
                    'print' => [
                        'type' => $n['cover_print'],
                        'range_key' => $coverPrint['range_key'],
                        'range_sheets' => $coverPrint['range_sheets'],
                        'price_per_sheet' => $this->money((float)$coverPrint['price_per_sheet']),
                        'cost' => $this->money($coverPrintCost),
                        'description' => (string)$coverPrint['description'],
                    ],
                    'lamination' => $coverLamination === null ? null : [
                        'name' => $coverLamination['name'],
                        'sheets' => $coverLamination['sheets'],
                        'price_per_sheet' => $this->money((float)$coverLamination['price_per_sheet']),
                        'cost' => $this->money((float)$coverLamination['cost']),
                        'description' => $coverLamination['description'],
                    ],
                ],
                'block' => [
                    'paper' => [
                        'items' => $blockItems,
                        'sheets' => $blockSheets,
                        'price_per_sheet' => $this->money($blockPaperPrice),
                        'cost' => $this->money($blockPaperCost),
                    ],
                    'print' => [
                        'type' => $n['block_print'],
                        'range_key' => $blockPrint['range_key'],
                        'range_sheets' => $blockPrint['range_sheets'],
                        'price_per_sheet' => $this->money((float)$blockPrint['price_per_sheet']),
                        'cost' => $this->money($blockPrintCost),
                        'description' => (string)$blockPrint['description'],
                    ],
                ],
                'binding' => [
                    'name' => $binding['name'],
                    'quantity' => $quantity,
                    'price_per_piece' => $this->money($bindingPrice),
                    'cost' => $this->money($bindingCost),
                    'description' => $binding['description'],
                ],
                'post_processing' => array_map(fn(array $item): array => [
                    'name' => $item['name'],
                    'type' => $item['type'],
                    'unit' => $item['unit'],
                    'cost' => $this->money((float)$item['cost']),
                    'description' => $item['description'],
                ], $serviceItems),
                'logistics' => array_map(fn(array $x): array => [
                    'name' => $x['name'],
                    'cost' => $this->money((float)$x['cost']),
                    'description' => $x['description'],
                ], $logisticsItems),
                'cost' => [
                    'cover_paper' => $this->money($coverPaperCost),
                    'cover_print' => $this->money($coverPrintCost),
                    'cover_lamination' => $this->money($coverLaminationCost),
                    'block_paper' => $this->money($blockPaperCost),
                    'block_print' => $this->money($blockPrintCost),
                    'binding' => $this->money($bindingCost),
                    'post_processing' => $this->money($postProcessingCost),
                    'logistics' => $this->money($logisticsCost),
                    'total' => $this->money($totalCost),
                ],
                'pricing' => [
                    'markup_base' => $this->money($markupBase),
                    'default_markup_percentage' => $this->percent($defaultMarkupRate * 100),
                    'applied_markup_percentage' => $this->percent($appliedMarkupRate * 100),
                    'main_markup' => $this->money($markup),
                    'markup_total' => $this->money($markup),
                    'raw_selling_price' => $this->money($rawSellingPrice),
                    'rounding' => $this->money($rounding),
                    'selling_price' => $this->money($sellingPrice),
                    'tax_rate_percentage' => $this->percent($taxRate * 100),
                    'tax' => $this->money($tax),
                    'profit' => $this->money($profit),
                    'profitability_percentage' => $totalCost > 0 ? $this->percent(($profit / $totalCost) * 100) : 0.0,
                    'margin_percentage' => $sellingPrice > 0 ? $this->percent(($profit / $sellingPrice) * 100) : 0.0,
                ],
            ];
        }

        return $result;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input, bool $isAdmin): array
    {
        $format = trim((string)($input['format'] ?? ''));
        $formats = $this->productFormats();
        if ($format === '' || !isset($formats[$format]) || !$this->supportsModule((array)$formats[$format], 'notepad')) {
            throw new RuntimeException('Выберите корректный формат блокнота.');
        }

        $quantity = (int)($input['quantity'] ?? 0);
        if ($quantity < 1 || $quantity > 1000) {
            throw new RuntimeException('Тираж должен быть от 1 до 1000 шт.');
        }
        $pages = (int)($input['pages'] ?? 0);
        if ($pages < 10 || $pages > 200) {
            throw new RuntimeException('Количество листов должно быть от 10 до 200.');
        }

        $width = null;
        $height = null;
        if ($format === 'Кастомный') {
            $width = (int)($input['width'] ?? 0);
            $height = (int)($input['height'] ?? 0);
            if ($width < 10 || $width > 310) {
                throw new RuntimeException('Ширина должна быть от 10 до 310 мм.');
            }
            if ($height < 10 || $height > 440) {
                throw new RuntimeException('Высота должна быть от 10 до 440 мм.');
            }
            if ((int)$this->customLayout($width, $height)['pieces'] < 1) {
                throw new RuntimeException('Указанный размер не помещается в печатное поле SRA3 с учётом припусков.');
            }
        }

        $orientation = trim((string)($input['orientation'] ?? 'long'));
        if (!in_array($orientation, ['long', 'short'], true)) {
            throw new RuntimeException('Некорректная ориентация брошюровки.');
        }

        $coverPaper = trim((string)($input['cover_paper'] ?? ''));
        $blockPaper = trim((string)($input['block_paper'] ?? ''));
        foreach ([$coverPaper, $blockPaper] as $paper) {
            if (!array_key_exists($paper, (array)($this->config['PAPER_TYPES'] ?? []))) {
                throw new RuntimeException('Выберите корректный тип бумаги.');
            }
        }

        $coverPrint = trim((string)($input['cover_print'] ?? ''));
        $blockPrint = trim((string)($input['block_print'] ?? ''));
        if (!$this->isPrintTypeKnown($coverPrint) || !$this->isPrintTypeKnown($blockPrint)) {
            throw new RuntimeException('Выберите корректный тип печати.');
        }

        $coverLamination = trim((string)($input['cover_lamination'] ?? ''));
        if ($coverLamination !== '') {
            $row = $this->postProcessing()[$coverLamination] ?? null;
            if (!is_array($row) || !$this->supportsModule($row, 'notepad') || (($row['group'] ?? null) !== 'lamination' && !str_contains($coverLamination, 'Ламинация'))) {
                throw new RuntimeException('Выберите корректную ламинацию обложки.');
            }
        }

        $binding = trim((string)($input['binding'] ?? ''));
        $bindingRow = $this->postProcessing()[$binding] ?? null;
        if ($binding === '' || !is_array($bindingRow) || !$this->supportsModule($bindingRow, 'notepad') || !str_contains($binding, 'Пружина')) {
            throw new RuntimeException('Выберите корректный тип пружины.');
        }

        $postProcessing = [];
        foreach ((array)($input['post_processing'] ?? []) as $raw) {
            $name = trim(is_array($raw) ? (string)($raw['name'] ?? '') : (string)$raw);
            if ($name === '' || in_array($name, $postProcessing, true)) {
                continue;
            }
            $row = $this->postProcessing()[$name] ?? null;
            if (!is_array($row) || !$this->supportsModule($row, 'notepad') || str_contains($name, 'Ламинация') || str_contains($name, 'Пружина')) {
                throw new RuntimeException('Недоступная услуга для блокнотов: ' . $name);
            }
            $postProcessing[] = $name;
        }

        $markup = null;
        if ($isAdmin && isset($input['main_markup_percentage']) && $input['main_markup_percentage'] !== '') {
            $markup = MarkupPolicy::manualPercent($input['main_markup_percentage']);
        }

        return [
            'format' => $format,
            'quantity' => $quantity,
            'pages' => $pages,
            'width' => $width,
            'height' => $height,
            'orientation' => $orientation,
            'cover_paper' => $coverPaper,
            'cover_print' => $coverPrint,
            'cover_lamination' => $coverLamination,
            'block_paper' => $blockPaper,
            'block_print' => $blockPrint,
            'binding' => $binding,
            'post_processing' => $postProcessing,
            'logistics' => ExtraServices::normalizeSelection($input['logistics'] ?? [], $this->config, 'notepad'),
            'main_markup_percentage' => $markup,
        ];
    }

    /** @return array<string,array<string,mixed>> */

    /** @param array<string,mixed> $row */
    private function formatSortOrder(string $name, array $row, int $originalIndex): int
    {
        if ($name === 'Кастомный') {
            return PHP_INT_MAX;
        }

        $explicit = $row['sortOrder'] ?? $row['sort_order'] ?? null;
        if (is_numeric($explicit) && (int)$explicit > 0) {
            return (int)$explicit;
        }

        $default = [
            'A3' => 100,
            'A4' => 200,
            'A5' => 300,
            'A6' => 400,
            'A7' => 500,
            'Визитка' => 600,
            'Евро' => 700,
            'Евро Визитка' => 800,
            'Квадрат 200×200' => 900,
            'Квадрат 200x200' => 900,
        ];

        return $default[$name] ?? (10000 + $originalIndex);
    }

    private function productFormats(): array
    {
        return (array)($this->config['SERVICES']['PRODUCT_FORMATS'] ?? []);
    }

    /** @return array<string,array<string,mixed>> */
    private function postProcessing(): array
    {
        return (array)($this->config['SERVICES']['POST_PROCESSING'] ?? []);
    }

    /** @param array<string,mixed> $row */
    private function supportsModule(array $row, string $module): bool
    {
        return in_array($module, array_map('strval', (array)($row['modules'] ?? [])), true);
    }

    private function paperPrice(string $paper): float
    {
        return max(0.0, (float)($this->config['PAPER_TYPES'][$paper] ?? 0));
    }

    private function isPrintTypeKnown(string $type): bool
    {
        if ($type === '') return false;
        return array_key_exists($type, (array)($this->config['PRINT_PRICES'] ?? []))
            || array_key_exists($type, (array)($this->config['PRINT_COEFFICIENTS'] ?? []));
    }

    /** @return array<string,mixed> */
    private function layout(string $format, ?int $width, ?int $height): array
    {
        if ($format === 'Кастомный' && $width && $height) {
            $custom = $this->customLayout($width, $height);
            return [
                'pieces' => max(1, (int)$custom['pieces']),
                'label' => "Кастомный ({$width}×{$height} мм)",
                'width' => $width,
                'height' => $height,
                'orientation' => $custom['orientation'],
            ];
        }
        $row = (array)($this->productFormats()[$format] ?? []);
        $w = isset($row['width']) ? (int)$row['width'] : null;
        $h = isset($row['height']) ? (int)$row['height'] : null;
        $label = $format . ($w && $h ? " ({$w}×{$h} мм)" : '');
        return [
            'pieces' => max(1, (int)($row['pieces'] ?? 1)),
            'label' => $label,
            'width' => $w,
            'height' => $h,
            'orientation' => null,
        ];
    }

    /** @return array{pieces:int,orientation:string} */
    private function customLayout(int $width, int $height): array
    {
        $area = (array)($this->config['PRINTABLE_AREA'] ?? []);
        $printableWidth = max(1, (int)($area['width'] ?? 312));
        $printableHeight = max(1, (int)($area['height'] ?? 440));
        $bleed = max(0, (int)($area['bleed'] ?? 2));
        $itemWidth = $width + ($bleed * 2);
        $itemHeight = $height + ($bleed * 2);
        $normal = (int)(floor($printableWidth / $itemWidth) * floor($printableHeight / $itemHeight));
        $rotated = (int)(floor($printableWidth / $itemHeight) * floor($printableHeight / $itemWidth));
        return [
            'pieces' => max($normal, $rotated),
            'orientation' => $normal >= $rotated ? 'horizontal' : 'rotated',
        ];
    }

    /** @return array<string,mixed> */
    private function legacyPrintDetails(string $type, int $specificSheets, int $totalSheets): array
    {
        if ($type === '0+0' || $specificSheets <= 0) {
            return [
                'range_key' => '0+0',
                'range_sheets' => $totalSheets,
                'price_per_sheet' => 0.0,
                'total_cost' => 0.0,
                'description' => 'Без печати',
            ];
        }

        $prices = (array)($this->config['PRINT_PRICES'][$type] ?? []);
        if ($prices) {
            $rangeKey = $this->legacyPriceRangeKey($totalSheets);
            $price = (float)($prices[$rangeKey] ?? $prices['0-10'] ?? 0);
            $billedPrice = PrintTiers::effectivePrice($prices, $rangeKey, $totalSheets);
            return [
                'range_key' => $rangeKey,
                'range_sheets' => $totalSheets,
                'price_per_sheet' => $price,
                'total_cost' => $price * $specificSheets,
                'billed_cost' => $billedPrice * $specificSheets,
                'description' => "Диапазон {$rangeKey} по общим {$totalSheets} листам",
            ];
        }

        $basePrice = (float)($this->config['PRINT_PRICES']['4+0']['0-10'] ?? 0);
        $coefficient = (float)($this->config['PRINT_COEFFICIENTS'][$type] ?? 1);
        $price = $basePrice * $coefficient;
        return [
            'range_key' => 'legacy-coefficient',
            'range_sheets' => $totalSheets,
            'price_per_sheet' => $price,
            'total_cost' => $price * $specificSheets,
            'description' => "Legacy: 4+0 (0-10) × коэффициент {$coefficient}",
        ];
    }

    private function legacyPriceRangeKey(int $sheets): string
    { return PrintTiers::rangeKey($sheets); }

    /** @return array<string,mixed> */
    private function notepadServiceCost(string $name, int $quantity, int $totalSheets): array
    {
        $row = $this->postProcessing()[$name] ?? null;
        if (!is_array($row)) {
            throw new RuntimeException('Услуга не найдена: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        $type = (string)($row['type'] ?? 'fixed');
        $unit = (string)($row['unit'] ?? 'шт');
        $cost = 0.0;
        $description = '';
        if ($type === 'per_sheet') {
            $cost = $price * $totalSheets;
            $description = "{$totalSheets} лист. × {$price} ₽";
        } elseif ($type === 'per_piece') {
            // Legacy UI блокнотов не имеет поля количества операций.
            $cost = $price * $quantity;
            $description = "{$quantity} шт. × {$price} ₽";
        } elseif ($type === 'per_corner') {
            $corners = max(1, (int)($row['defaultCorners'] ?? 4));
            $cost = $price * $quantity * $corners;
            $description = "{$quantity} шт. × {$corners} {$unit} × {$price} ₽";
        } else {
            $cost = $price;
            $description = 'фиксированная стоимость';
        }
        return [
            'name' => $name,
            'type' => $type,
            'unit' => $unit,
            'cost' => $cost,
            'description' => $description,
        ];
    }

    private function markupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->config['MARKUP_THRESHOLDS'] ?? []));
    }

    /** @param array<int,array<string,mixed>> $items @return array<string,mixed> */


    private function roundUp(float $value, float $step): float
    {
        return $step > 0 ? ceil(round($value / $step, 6)) * $step : $value;
    }

    private function money(float $value): float
    {
        return round($value + 0.0000001, 2);
    }

    private function percent(float $value): float
    {
        return round($value + 0.0000001, 1);
    }
}
