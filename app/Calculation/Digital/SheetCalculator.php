<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use RuntimeException;
use CalcV2\Calculation\MarkupPolicy;

require_once __DIR__ . '/../MarkupPolicy.php';

require_once __DIR__ . '/SheetOptions.php';

require_once __DIR__ . '/ProductionTimes.php';

require_once __DIR__ . '/PrintTiers.php';

final class SheetCalculator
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
            if (!$this->supportsModule($row, 'sheet')) {
                continue;
            }
            $formats[] = [
                'id' => (string)$name,
                'label' => (string)$name,
                'width' => $row['width'] ?? null,
                'height' => $row['height'] ?? null,
                'pieces' => $row['pieces'] ?? null,
                'min_quantity' => (int)($row['minQuantity'] ?? 1),
                'default_paper' => $row['defaultPaperType'] ?? null,
                'allowed_papers' => array_values((array)($row['allowedPaperTypes'] ?? [])),
                '_sort_order' => $this->formatSortOrder((string)$name, (array)$row, $formatIndex++),
                'custom' => (string)$name === 'Кастомный',
            ];
        }


        usort($formats, static fn(array $a, array $b): int => ((int)$a['_sort_order']) <=> ((int)$b['_sort_order']));
        foreach ($formats as &$formatRow) {
            unset($formatRow['_sort_order']);
        }
        unset($formatRow);

        $post = [];
        foreach ($this->postProcessing() as $name => $row) {
            if (!$this->supportsModule($row, 'sheet')) {
                continue;
            }
            $post[] = [
                'id' => (string)$name,
                'label' => (string)$name,
                'type' => (string)($row['type'] ?? 'fixed'),
                'group' => $row['group'] ?? null,
                'unit' => (string)($row['unit'] ?? 'шт'),
                'input_required' => (bool)($row['inputRequired'] ?? false),
                'default_count' => (int)($row['defaultPerPiece'] ?? $row['defaultCorners'] ?? 1),
                'max_count' => isset($row['maxPerPiece']) ? (int)$row['maxPerPiece'] : (isset($row['maxCorners']) ? (int)$row['maxCorners'] : null),
            ];
        }

        $logistics = [];
        foreach ($this->logistics() as $name => $row) {
            if (!$this->supportsModule($row, 'sheet')) {
                continue;
            }
            $logistics[] = ['id' => (string)$name, 'label' => (string)$name];
        }

        $printTypes = [];
        foreach (array_keys((array)($this->config['PRINT_PRICES'] ?? [])) as $type) {
            $printTypes[(string)$type] = true;
        }
        foreach (array_keys((array)($this->config['PRINT_COEFFICIENTS'] ?? [])) as $type) {
            $printTypes[(string)$type] = true;
        }

        return [
            'module' => 'sheet',
            'title' => 'Листовая продукция',
            'formats' => $formats,
            'papers' => array_values(array_map('strval', array_keys((array)($this->config['PAPER_TYPES'] ?? [])))),
            'print_types' => array_values(array_keys($printTypes)),
            'post_processing' => $post,
            'logistics' => $logistics,
            'rounding_step' => 50,
        ] + SheetOptions::meta($this->config);
    }

    /**
     * @param array<string,mixed> $input
     * @return array<string,mixed>
     */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $normalized = $this->normalize($input, $isAdmin);
        $format = $normalized['format'];
        $requestedQuantity = $normalized['requested_quantity'];
        $formatDetails = $this->formatDetails($format, $requestedQuantity, $normalized['width'], $normalized['height']);
        $pieces = max(1, (int)$formatDetails['pieces']);
        $minQuantity = max(1, (int)$formatDetails['min_quantity']);

        $calculationQuantity = max($requestedQuantity, $minQuantity);
        if ($pieces > 1 && $calculationQuantity % $pieces !== 0) {
            $calculationQuantity = (int)(ceil($calculationQuantity / $pieces) * $pieces);
        }

        $formatDetails = $this->formatDetails($format, $calculationQuantity, $normalized['width'], $normalized['height']);
        $sheets = (int)$formatDetails['sheets'];

        $paperPrice = $this->paperPrice($normalized['paper_type']);
        $paperCost = $paperPrice * $sheets;
        $print = $this->printDetails($normalized['print_type'], $sheets, $sheets);
        $printCost = (float)$print['total_cost'];
        // Себестоимость — строго по тарифу поставщика; клиенту печать не дороже первого заказа следующего диапазона.
        $printBilledCost = (float)($print['billed_cost'] ?? $printCost);

        $postItems = [];
        $laminationCost = 0.0;
        $additionalServicesCost = 0.0;
        foreach ($normalized['post_processing'] as $service) {
            $serviceResult = $this->serviceCost(
                $service['name'],
                $service['count'],
                $calculationQuantity,
                $sheets
            );
            $postItems[] = $serviceResult;
            if (($serviceResult['group'] ?? null) === 'lamination') {
                $laminationCost += (float)$serviceResult['cost'];
            } else {
                $additionalServicesCost += (float)$serviceResult['cost'];
            }
        }
        $postProcessingCost = $laminationCost + $additionalServicesCost;

        $logisticsItems = [];
        $logisticsCost = 0.0;
        foreach ($normalized['logistics'] as $name) {
            $item = $this->logisticsCost($name, $calculationQuantity);
            $logisticsItems[] = $item;
            $logisticsCost += (float)$item['cost'];
        }

        $totalCost = $paperCost + $printCost + $postProcessingCost + $logisticsCost;
        $markupBase = $paperCost + $printBilledCost + $laminationCost;
        $defaultMarkupRate = $this->markupRate($markupBase);
        $appliedMarkupRate = $isAdmin && $normalized['main_markup_percentage'] !== null
            ? max(0.0, (float)$normalized['main_markup_percentage'] / 100)
            : $defaultMarkupRate;
        $mainMarkup = $markupBase * $appliedMarkupRate;
        $additionalServicesMarkupRate = 0.50;
        $additionalServicesMarkup = $additionalServicesCost * $additionalServicesMarkupRate;
        $rawSellingPrice = $markupBase + $mainMarkup + $additionalServicesCost + $additionalServicesMarkup + $logisticsCost;
        $sellingPrice = $this->roundUp($rawSellingPrice, 50.0);
        $rounding = $sellingPrice - $rawSellingPrice;
        $taxRate = max(0.0, (float)($this->config['TAX_RATE'] ?? 0));
        $tax = $sellingPrice * $taxRate;
        $profit = $sellingPrice - $tax - $totalCost;
        $unitPriceBase = max(0.0, $sellingPrice - $logisticsCost);
        $unitPrice = $requestedQuantity > 0 ? $unitPriceBase / $requestedQuantity : 0.0;

        $productionTime = ProductionTimes::calculate($this->config, 'sheet', $calculationQuantity, $postItems);

        $result = [
            'module' => 'sheet',
            'title' => 'Листовая продукция',
            'requested_quantity' => $requestedQuantity,
            'calculation_quantity' => $calculationQuantity,
            'quantity_adjusted' => $calculationQuantity !== $requestedQuantity,
            'format' => [
                'id' => $format,
                'label' => $formatDetails['label'],
                'width' => $formatDetails['width'],
                'height' => $formatDetails['height'],
                'pieces_per_sheet' => $pieces,
                'sheets' => $sheets,
                'orientation' => $formatDetails['orientation'] ?? null,
            ],
            'selection' => [
                'paper_type' => $normalized['paper_type'],
                'print_type' => $normalized['print_type'],
                'post_processing' => array_map(function(array $x) use ($appliedMarkupRate): array {
                    $cost = (float)($x['cost'] ?? 0);
                    $clientPrice = (($x['group'] ?? null) === 'lamination')
                        ? $cost * (1 + $appliedMarkupRate)
                        : $cost * 1.50;
                    return [
                        'name' => $x['name'],
                        'count' => $x['count'],
                        'client_price' => $this->money($clientPrice),
                    ];
                }, $postItems),
                'logistics' => $normalized['logistics'],
            ],
            'production_time' => $productionTime,
            'selling_price' => $this->money($sellingPrice),
            'price_per_piece' => $this->money($unitPrice),
            'logistics_included' => !empty($normalized['logistics']),
            'logistics_details' => array_map(fn(array $x): array => [
                'name' => $x['name'],
                'client_price' => $this->money((float)$x['cost']),
            ], $logisticsItems),
        ];

        if ($isAdmin) {
            $result['admin'] = [
                'paper' => [
                    'sheets' => $sheets,
                    'price_per_sheet' => $this->money($paperPrice),
                    'cost' => $this->money($paperCost),
                ],
                'print' => [
                    'type' => $normalized['print_type'],
                    'range_key' => $print['range_key'],
                    'range_sheets' => $print['range_sheets'],
                    'price_per_sheet' => $this->money((float)$print['price_per_sheet']),
                    'cost' => $this->money($printCost),
                ],
                'post_processing' => array_map(fn(array $x): array => [
                    'name' => $x['name'],
                    'group' => $x['group'],
                    'count' => $x['count'],
                    'unit' => $x['unit'],
                    'cost' => $this->money((float)$x['cost']),
                    'description' => $x['description'],
                ], $postItems),
                'logistics' => array_map(fn(array $x): array => [
                    'name' => $x['name'],
                    'cost' => $this->money((float)$x['cost']),
                    'description' => $x['description'],
                ], $logisticsItems),
                'cost' => [
                    'paper' => $this->money($paperCost),
                    'print' => $this->money($printCost),
                    'lamination' => $this->money($laminationCost),
                    'additional_services' => $this->money($additionalServicesCost),
                    'post_processing_total' => $this->money($postProcessingCost),
                    'logistics' => $this->money($logisticsCost),
                    'total' => $this->money($totalCost),
                ],
                'pricing' => [
                    'markup_base' => $this->money($markupBase),
                    'default_markup_percentage' => $this->percent($defaultMarkupRate * 100),
                    'applied_markup_percentage' => $this->percent($appliedMarkupRate * 100),
                    'main_markup' => $this->money($mainMarkup),
                    'additional_services_markup_percentage' => 50.0,
                    'additional_services_markup' => $this->money($additionalServicesMarkup),
                    'markup_total' => $this->money($mainMarkup + $additionalServicesMarkup),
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
        foreach (['format', 'quantity', 'width', 'height', 'print_type', 'paper_type'] as $field) {
            if (isset($input[$field]) && !is_scalar($input[$field])) {
                throw new RuntimeException('Некорректное значение поля «' . $field . '».');
            }
        }
        $format = trim((string)($input['format'] ?? ''));
        $formats = $this->productFormats();
        if ($format === '' || !isset($formats[$format]) || !$this->supportsModule((array)$formats[$format], 'sheet')) {
            throw new RuntimeException('Выберите корректный формат листовой продукции.');
        }

        $requestedQuantity = (int)($input['quantity'] ?? 0);
        if ($requestedQuantity < 1) {
            throw new RuntimeException('Укажите корректный тираж.');
        }
        if ($requestedQuantity > 1000000) {
            throw new RuntimeException('Тираж не может превышать 1 000 000 шт.');
        }

        $width = null;
        $height = null;
        if ($format === 'Кастомный') {
            $width = (int)($input['width'] ?? 0);
            $height = (int)($input['height'] ?? 0);
            if ($width < 1 || $height < 1) {
                throw new RuntimeException('Для кастомного формата укажите ширину и высоту.');
            }
            $layout = $this->customLayout($width, $height);
            if ((int)$layout['pieces'] < 1) {
                throw new RuntimeException('Указанный размер не помещается в печатное поле SRA3 с учётом припусков.');
            }
        }

        $printType = trim((string)($input['print_type'] ?? ''));
        if (!$this->isPrintTypeKnown($printType)) {
            throw new RuntimeException('Выберите корректный тип печати.');
        }

        $paperType = trim((string)($input['paper_type'] ?? ''));
        if (!array_key_exists($paperType, (array)($this->config['PAPER_TYPES'] ?? []))) {
            throw new RuntimeException('Выберите корректный тип бумаги.');
        }
        $allowedPapers = (array)($formats[$format]['allowedPaperTypes'] ?? []);
        if ($allowedPapers && !in_array($paperType, $allowedPapers, true)) {
            throw new RuntimeException('Эта бумага недоступна для выбранного формата.');
        }

        $post = [];
        $seen = [];
        $rawPost = $input['post_processing'] ?? [];
        if (!is_array($rawPost)) {
            throw new RuntimeException('Некорректный список дополнительных услуг.');
        }
        foreach ($rawPost as $raw) {
            if (is_string($raw)) {
                $name = trim($raw);
                $count = 1;
            } elseif (is_array($raw)) {
                $name = trim((string)($raw['name'] ?? ''));
                $count = (int)($raw['count'] ?? 1);
            } else {
                continue;
            }
            if ($name === '' || isset($seen[$name])) {
                continue;
            }
            $service = $this->postProcessing()[$name] ?? null;
            if (!is_array($service) || !$this->supportsModule($service, 'sheet')) {
                throw new RuntimeException('Недоступная услуга: ' . $name);
            }
            $count = max(1, $count);
            $max = isset($service['maxPerPiece']) ? (int)$service['maxPerPiece'] : (isset($service['maxCorners']) ? (int)$service['maxCorners'] : null);
            if ($max !== null) {
                $count = min($count, max(1, $max));
            }
            $post[] = ['name' => $name, 'count' => $count];
            $seen[$name] = true;
        }
        $laminations = array_values(array_filter($post, fn(array $x): bool => (($this->postProcessing()[$x['name']]['group'] ?? null) === 'lamination')));
        if (count($laminations) > 1) {
            throw new RuntimeException('Можно выбрать только один тип ламинации.');
        }

        $logistics = [];
        foreach ((array)($input['logistics'] ?? []) as $rawName) {
            $name = trim((string)$rawName);
            if ($name === '' || in_array($name, $logistics, true)) {
                continue;
            }
            $row = $this->logistics()[$name] ?? null;
            if (!is_array($row) || !$this->supportsModule($row, 'sheet')) {
                throw new RuntimeException('Недоступная логистическая услуга: ' . $name);
            }
            $logistics[] = $name;
        }

        $markup = null;
        if ($isAdmin && isset($input['main_markup_percentage']) && $input['main_markup_percentage'] !== '') {
            $markup = MarkupPolicy::manualPercent($input['main_markup_percentage']);
        }

        return [
            'format' => $format,
            'requested_quantity' => $requestedQuantity,
            'width' => $width,
            'height' => $height,
            'print_type' => $printType,
            'paper_type' => $paperType,
            'post_processing' => $post,
            'logistics' => $logistics,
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

    /** @return array<string,array<string,mixed>> */
    private function logistics(): array
    {
        return (array)($this->config['SERVICES']['LOGISTICS'] ?? []);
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
        if ($type === '') {
            return false;
        }
        return array_key_exists($type, (array)($this->config['PRINT_PRICES'] ?? []))
            || array_key_exists($type, (array)($this->config['PRINT_COEFFICIENTS'] ?? []));
    }

    /** @return array<string,mixed> */
    private function formatDetails(string $format, int $quantity, ?int $width, ?int $height): array
    {
        if ($format === 'Кастомный' && $width && $height) {
            $layout = $this->customLayout($width, $height);
            $pieces = max(1, (int)$layout['pieces']);
            return [
                'pieces' => $pieces,
                'sheets' => (int)ceil($quantity / $pieces),
                'min_quantity' => $pieces,
                'label' => "Кастомный ({$width}×{$height} мм)",
                'width' => $width,
                'height' => $height,
                'orientation' => $layout['orientation'],
            ];
        }
        $row = $this->productFormats()[$format] ?? [];
        $pieces = max(1, (int)($row['pieces'] ?? 1));
        $width = isset($row['width']) ? (int)$row['width'] : null;
        $height = isset($row['height']) ? (int)$row['height'] : null;
        $label = $format;
        if ($width && $height) {
            $label .= " ({$width}×{$height} мм)";
        }
        return [
            'pieces' => $pieces,
            'sheets' => (int)ceil($quantity / $pieces),
            'min_quantity' => max(1, (int)($row['minQuantity'] ?? 1)),
            'label' => $label,
            'width' => $width,
            'height' => $height,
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
    private function printDetails(string $type, int $specificSheets, int $rangeSheets): array
    {
        if ($type === '0+0' || $specificSheets <= 0) {
            return [
                'range_key' => '0+0',
                'range_sheets' => $rangeSheets,
                'price_per_sheet' => 0.0,
                'total_cost' => 0.0,
            ];
        }
        $rangeKey = $this->priceRangeKey($rangeSheets);
        $prices = (array)($this->config['PRINT_PRICES'][$type] ?? []);
        if (!$prices) {
            $coeff = (float)($this->config['PRINT_COEFFICIENTS'][$type] ?? 1);
            $baseType = str_ends_with($type, '+1') ? '4+4' : '4+0';
            $basePrices = (array)($this->config['PRINT_PRICES'][$baseType] ?? $this->config['PRINT_PRICES']['4+0'] ?? []);
            $prices = array_map(static fn($v): float => (float)$v * $coeff, $basePrices);
        }
        $price = (float)($prices[$rangeKey] ?? $prices['0-10'] ?? 0);
        $billed = PrintTiers::effectivePrice($prices, $rangeKey, $rangeSheets);
        return [
            'range_key' => $rangeKey,
            'range_sheets' => $rangeSheets,
            'price_per_sheet' => $price,
            'total_cost' => $price * $specificSheets,
            'billed_cost' => $billed * $specificSheets,
        ];
    }

    private function priceRangeKey(int $sheets): string
    {
        if ($sheets < 10) return '0-10';
        if ($sheets < 50) return '10-50';
        if ($sheets < 100) return '50-100';
        if ($sheets < 200) return '100-200';
        return '>200';
    }

    /** @return array<string,mixed> */
    private function serviceCost(string $name, int $count, int $quantity, int $sheets): array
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
            $cost = $price * $sheets;
            $description = "{$sheets} лист. × {$price} ₽";
        } elseif ($type === 'per_piece' || $type === 'per_corner') {
            $cost = $price * $quantity * $count;
            $description = "{$count} {$unit} × {$quantity} шт. × {$price} ₽";
        } else {
            $cost = $price;
            $description = 'фиксированная стоимость';
        }
        return [
            'name' => $name,
            'group' => $row['group'] ?? null,
            'type' => $type,
            'count' => $count,
            'unit' => $unit,
            'cost' => $cost,
            'description' => $description,
        ];
    }

    /** @return array<string,mixed> */
    private function logisticsCost(string $name, int $quantity): array
    {
        $row = $this->logistics()[$name] ?? null;
        if (!is_array($row)) {
            throw new RuntimeException('Логистическая услуга не найдена: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        $type = (string)($row['type'] ?? 'fixed');
        $cost = $type === 'per_piece' ? $price * $quantity : $price;
        return [
            'name' => $name,
            'cost' => $cost,
            'description' => $type === 'per_piece' ? "{$name} ({$quantity} шт.)" : $name,
        ];
    }

    private function markupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->config['MARKUP_THRESHOLDS'] ?? []));
    }

    /** @param array<int,array<string,mixed>> $postItems @return array<string,mixed> */


    private function roundUp(float $value, float $step): float
    {
        if ($step <= 0) return $value;
        return ceil(round($value / $step, 6)) * $step;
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
