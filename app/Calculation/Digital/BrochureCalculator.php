<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use RuntimeException;
use CalcV2\Calculation\MarkupPolicy;

require_once __DIR__ . '/../MarkupPolicy.php';

require_once __DIR__ . '/ProductionTimes.php';
require_once __DIR__ . '/PrintTiers.php';

final class BrochureCalculator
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
            if (!$this->supportsModule((array)$row, 'brochure')) {
                continue;
            }
            $formats[] = [
                'id' => (string)$name,
                'label' => (string)$name,
                'width' => $row['width'] ?? null,
                'height' => $row['height'] ?? null,
                '_sort_order' => $this->formatSortOrder((string)$name, (array)$row, $formatIndex++),
                'custom' => (string)$name === 'Кастомный',
                'default_paper' => $row['defaultPaperType'] ?? null,
                'allowed_papers' => array_values(array_filter(
                    array_map('strval', (array)($row['allowedPaperTypes'] ?? [])),
                    fn(string $paper): bool => array_key_exists($paper, $this->paperTypes())
                )),
            ];
        }


        usort($formats, static fn(array $a, array $b): int => ((int)$a['_sort_order']) <=> ((int)$b['_sort_order']));
        foreach ($formats as &$formatRow) {
            unset($formatRow['_sort_order']);
        }
        unset($formatRow);

        $printTypes = [];
        foreach (array_keys((array)($this->config['PRINT_PRICES'] ?? [])) as $type) {
            $printTypes[(string)$type] = true;
        }
        foreach (array_keys((array)($this->config['PRINT_COEFFICIENTS'] ?? [])) as $type) {
            if ((string)$type !== '0+0') {
                $printTypes[(string)$type] = true;
            }
        }
        $order = ['4+0','4+4','1+0','1+1'];
        $types = array_keys($printTypes);
        usort($types, static function(string $a, string $b) use ($order): int {
            $ia = array_search($a, $order, true);
            $ib = array_search($b, $order, true);
            if ($ia === false && $ib === false) return strcmp($a, $b);
            if ($ia === false) return 1;
            if ($ib === false) return -1;
            return $ia <=> $ib;
        });

        $laminations = [];
        $bindings = [];
        $services = [];
        foreach ($this->postProcessing() as $name => $row) {
            if (!$this->supportsModule((array)$row, 'brochure')) continue;
            $entry = [
                'id' => (string)$name,
                'label' => (string)$name,
                'type' => (string)($row['type'] ?? 'fixed'),
                'unit' => (string)($row['unit'] ?? 'шт'),
                'input_required' => (bool)($row['inputRequired'] ?? false),
                'default_count' => max(1, (int)($row['defaultPerPiece'] ?? $row['defaultCorners'] ?? 1)),
                'max_count' => isset($row['maxPerPiece'])
                    ? (int)$row['maxPerPiece']
                    : (isset($row['maxCorners']) ? (int)$row['maxCorners'] : null),
            ];
            if (($row['group'] ?? null) === 'lamination') {
                $laminations[] = $entry;
            } elseif (($row['type'] ?? null) === 'per_piece' && empty($row['inputRequired'])) {
                $entry['kind'] = $this->bindingKind((string)$name, (array)$row);
                $bindings[] = $entry;
            } else {
                $services[] = $entry;
            }
        }

        $logistics = [];
        foreach ($this->logistics() as $name => $row) {
            if (!$this->supportsModule((array)$row, 'brochure')) continue;
            $logistics[] = ['id' => (string)$name, 'label' => (string)$name];
        }

        return [
            'module' => 'brochure',
            'title' => 'Брошюры',
            'formats' => $formats,
            'papers' => array_values(array_map('strval', array_keys($this->paperTypes()))),
            'print_types' => array_values($types),
            'laminations' => $laminations,
            'bindings' => $bindings,
            'services' => $services,
            'logistics' => $logistics,
            'binding_sides' => [
                ['id' => 'long', 'label' => 'По длинной стороне'],
                ['id' => 'short', 'label' => 'По короткой стороне'],
            ],
            'printable_area' => (array)($this->config['PRINTABLE_AREA'] ?? []),
            'defaults' => [
                'format' => 'A5',
                'quantity' => 1,
                'total_pages' => 12,
                'block_pages' => 12,
                'binding_side' => 'long',
                'block_print' => '4+4',
                'cover_print' => '4+4',
            ],
            'assembly_rate' => 0.15,
            'rounding_step' => 50,
        ];
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $n = $this->normalize($input, $isAdmin);
        $pageInfo = $this->normalizePages($n['requested_block_pages'], $n['binding'], $n['block_print']);
        $n['block_pages'] = $pageInfo['calculation_block_pages'];
        $n['calculation_total_pages'] = $n['block_pages'] + $n['cover_page_count'];

        $layout = $this->layout(
            $n['closed_width'],
            $n['closed_height'],
            $n['binding_side'],
            $n['binding'],
            $n['block_pages'],
            $n['quantity'],
            $n['has_cover'],
            $n['block_print'],
            $n['cover_print']
        );

        if (!$layout['page_fits']) {
            throw new RuntimeException('Закрытый размер не проходит в печатное поле.');
        }
        if (!$layout['spread_fits']) {
            $s = $layout['spread'];
            $a = (array)($this->config['PRINTABLE_AREA'] ?? []);
            throw new RuntimeException("Раскрытый размер {$s['width']}×{$s['height']} мм не проходит в печатное поле " . (int)($a['width'] ?? 312) . '×' . (int)($a['height'] ?? 440) . ' мм.');
        }

        if ($n['has_cover']) {
            $layout = $this->combineCoverWhenPossible($layout, $n);
        }

        $totalSheets = (int)$layout['total_sheets'];
        $blockSheets = (int)$layout['block_sheets'];
        $coverSheets = (int)$layout['cover_sheets'];

        $blockPaperPrice = $this->paperPrice($n['block_paper']);
        $blockPaperCost = $blockPaperPrice * $blockSheets;
        $blockPrint = $this->printDetails($n['block_print'], $blockSheets, $totalSheets);
        $blockPrintCost = (float)$blockPrint['total_cost'];

        $blockLam = null;
        $blockLaminationCost = 0.0;
        if ($n['block_lamination'] !== '') {
            $blockLam = $this->laminationCost($n['block_lamination'], (int)$layout['block_lamination_sheets']);
            $blockLaminationCost = (float)$blockLam['cost'];
        }

        $coverPaperPrice = 0.0;
        $coverPaperCost = 0.0;
        $coverPrint = $this->printDetails($n['cover_print'], 0, $totalSheets);
        $coverPrintCost = 0.0;
        $coverLam = null;
        $coverLaminationCost = 0.0;

        if ($n['has_cover']) {
            if (!$layout['cover_combined_with_block']) {
                $coverPaperPrice = $this->paperPrice($n['cover_paper']);
                $coverPaperCost = $coverPaperPrice * $coverSheets;
                $coverPrint = $this->printDetails($n['cover_print'], $coverSheets, $totalSheets);
                $coverPrintCost = (float)$coverPrint['total_cost'];
            }
            if ($n['cover_lamination'] !== '') {
                $coverLam = $this->laminationCost($n['cover_lamination'], (int)$layout['cover_lamination_sheets']);
                $coverLaminationCost = (float)$coverLam['cost'];
            }
        }

        $binding = null;
        $bindingCost = 0.0;
        if ($n['binding'] !== '') {
            $binding = $this->bindingCost($n['binding'], $n['quantity']);
            $bindingCost = (float)$binding['cost'];
        }

        $serviceItems = [];
        $additionalPostProcessingCost = 0.0;
        foreach ($n['post_processing'] as $service) {
            $item = $this->serviceCost(
                $service['name'],
                $service['count'],
                $n['quantity'],
                $n['format'],
                $n['closed_width'],
                $n['closed_height']
            );
            $serviceItems[] = $item;
            $additionalPostProcessingCost += (float)$item['cost'];
        }

        $postBeforeAssembly = $blockLaminationCost + $coverLaminationCost + $bindingCost + $additionalPostProcessingCost;
        $assemblyBase = $blockPaperCost + $blockPrintCost + $coverPaperCost + $coverPrintCost + $postBeforeAssembly;
        $assemblyRate = 0.15;
        $assemblyCost = $n['assembly_enabled'] ? $assemblyBase * $assemblyRate : 0.0;

        $logisticsItems = [];
        $logisticsCost = 0.0;
        foreach ($n['logistics'] as $name) {
            $item = $this->logisticsCost($name, $n['quantity']);
            $logisticsItems[] = $item;
            $logisticsCost += (float)$item['cost'];
        }

        $totalCost = $assemblyBase + $assemblyCost + $logisticsCost;
        // Скидка границы диапазона печати уменьшает только цену клиенту, не себестоимость.
        $printTierDiscount = max(0.0, ((float)$blockPrint['total_cost'] - (float)($blockPrint['billed_cost'] ?? $blockPrint['total_cost'])) + ((float)$coverPrint['total_cost'] - (float)($coverPrint['billed_cost'] ?? $coverPrint['total_cost'])));
        $markupBase = max(0.0, $totalCost - $logisticsCost - $printTierDiscount);
        $defaultMarkupRate = $this->markupRate($markupBase);
        $appliedMarkupRate = $isAdmin && $n['main_markup_percentage'] !== null
            ? max(0.0, (float)$n['main_markup_percentage'] / 100)
            : $defaultMarkupRate;
        $mainMarkup = $markupBase * $appliedMarkupRate;
        $rawSelling = $markupBase + $mainMarkup + $logisticsCost;
        $sellingPrice = $this->roundUp($rawSelling, 50.0);
        $rounding = $sellingPrice - $rawSelling;
        $taxRate = max(0.0, (float)($this->config['TAX_RATE'] ?? 0));
        $tax = $sellingPrice * $taxRate;
        $profit = $sellingPrice - $tax - $totalCost;
        $pricePerPiece = $n['quantity'] > 0 ? max(0.0, $sellingPrice - $logisticsCost) / $n['quantity'] : 0.0;

        $timeItems = $serviceItems;
        if ($blockLam !== null) $timeItems[] = ['name' => $blockLam['name'], 'group' => 'lamination'];
        if ($coverLam !== null) $timeItems[] = ['name' => $coverLam['name'], 'group' => 'lamination'];
        $productionTime = ProductionTimes::calculate($this->config, 'brochure', $n['quantity'], $timeItems);

        $formatLabel = $n['format'] === 'Кастомный'
            ? "Кастомный ({$n['closed_width']}×{$n['closed_height']} мм)"
            : $n['format'] . " ({$n['closed_width']}×{$n['closed_height']} мм)";

        $result = [
            'module' => 'brochure',
            'title' => 'Брошюры',
            'quantity' => $n['quantity'],
            'requested_total_pages' => $n['requested_total_pages'],
            'calculation_total_pages' => $n['calculation_total_pages'],
            'cover_page_count' => $n['cover_page_count'],
            'requested_block_pages' => $n['requested_block_pages'],
            'calculation_block_pages' => $n['block_pages'],
            'page_adjusted' => $pageInfo['adjusted'],
            'page_divisor' => $pageInfo['divisor'],
            'format' => [
                'id' => $n['format'],
                'label' => $formatLabel,
                'width' => $n['closed_width'],
                'height' => $n['closed_height'],
            ],
            'binding_side' => $n['binding_side'],
            'binding_kind' => $this->bindingKind($n['binding']),
            'assembly_enabled' => $n['assembly_enabled'],
            'layout' => [
                'closed' => $layout['closed'],
                'spread' => $layout['spread'],
                'is_staple' => $layout['is_staple'],
                'block_units_per_copy' => $layout['block_units_per_copy'],
                'cover_units_per_copy' => $layout['cover_units_per_copy'],
                'block_layout_pieces' => $layout['block_layout_pieces'],
                'cover_layout_pieces' => $layout['cover_layout_pieces'],
                'cover_combined_with_block' => $layout['cover_combined_with_block'],
            ],
            'sheets' => [
                'block' => $blockSheets,
                'cover' => $coverSheets,
                'total' => $totalSheets,
                'block_lamination' => (int)$layout['block_lamination_sheets'],
                'cover_lamination' => (int)$layout['cover_lamination_sheets'],
            ],
            'selection' => [
                'binding_side' => $n['binding_side'],
                'binding' => $n['binding'],
                'block_paper' => $n['block_paper'],
                'block_print' => $n['block_print'],
                'block_lamination' => $n['block_lamination'],
                'has_cover' => $n['has_cover'],
                'cover_paper' => $n['has_cover'] ? $n['cover_paper'] : '',
                'cover_print' => $n['has_cover'] ? $n['cover_print'] : '',
                'cover_lamination' => $n['has_cover'] ? $n['cover_lamination'] : '',
                'post_processing' => array_map(static fn(array $x): array => ['name' => $x['name'], 'count' => $x['count']], $n['post_processing']),
                'logistics' => $n['logistics'],
            ],
            'production_time' => $productionTime,
            'selling_price' => $this->money($sellingPrice),
            'price_per_piece' => $this->money($pricePerPiece),
        ];

        if ($isAdmin) {
            $profitability = $totalCost > 0 ? ($profit / $totalCost) * 100 : 0.0;
            $margin = $sellingPrice > 0 ? ($profit / $sellingPrice) * 100 : 0.0;
            $result['admin'] = [
                'block' => [
                    'paper' => [
                        'name' => $n['block_paper'],
                        'sheets' => $blockSheets,
                        'price_per_sheet' => $this->money($blockPaperPrice),
                        'cost' => $this->money($blockPaperCost),
                    ],
                    'print' => $this->adminPrint($n['block_print'], $blockPrint),
                    'lamination' => $blockLam,
                ],
                'cover' => [
                    'enabled' => $n['has_cover'],
                    'combined_with_block' => $layout['cover_combined_with_block'],
                    'paper' => [
                        'name' => $n['cover_paper'],
                        'sheets' => $coverSheets,
                        'price_per_sheet' => $this->money($coverPaperPrice),
                        'cost' => $this->money($coverPaperCost),
                    ],
                    'print' => $this->adminPrint($n['cover_print'], $coverPrint),
                    'lamination' => $coverLam,
                ],
                'binding' => $binding,
                'post_processing' => $serviceItems,
                'logistics' => $logisticsItems,
                'assembly' => [
                    'enabled' => $n['assembly_enabled'],
                    'rate_percentage' => $this->percent($assemblyRate * 100),
                    'base' => $this->money($assemblyBase),
                    'cost' => $this->money($assemblyCost),
                ],
                'cost' => [
                    'block_paper' => $this->money($blockPaperCost),
                    'block_print' => $this->money($blockPrintCost),
                    'block_lamination' => $this->money($blockLaminationCost),
                    'cover_paper' => $this->money($coverPaperCost),
                    'cover_print' => $this->money($coverPrintCost),
                    'cover_lamination' => $this->money($coverLaminationCost),
                    'binding' => $this->money($bindingCost),
                    'post_processing' => $this->money($additionalPostProcessingCost),
                    'production_before_assembly' => $this->money($assemblyBase),
                    'assembly' => $this->money($assemblyCost),
                    'logistics' => $this->money($logisticsCost),
                    'total' => $this->money($totalCost),
                ],
                'pricing' => [
                    'markup_base' => $this->money($markupBase),
                    'default_markup_percentage' => $this->percent($defaultMarkupRate * 100),
                    'applied_markup_percentage' => $this->percent($appliedMarkupRate * 100),
                    'main_markup' => $this->money($mainMarkup),
                    'markup_total' => $this->money($mainMarkup),
                    'raw_selling_price' => $this->money($rawSelling),
                    'rounding' => $this->money($rounding),
                    'selling_price' => $this->money($sellingPrice),
                    'tax_rate_percentage' => $this->percent($taxRate * 100),
                    'tax' => $this->money($tax),
                    'profit' => $this->money($profit),
                    'profitability_percentage' => $this->percent($profitability),
                    'margin_percentage' => $this->percent($margin),
                ],
            ];
        }

        return $result;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input, bool $isAdmin): array
    {
        $format = trim((string)($input['format'] ?? ''));
        $formatRow = $this->productFormats()[$format] ?? null;
        if (!is_array($formatRow) || !$this->supportsModule($formatRow, 'brochure')) {
            throw new RuntimeException('Не выбран формат брошюры.');
        }

        $quantity = max(0, (int)($input['quantity'] ?? 0));
        if ($quantity < 1 || $quantity > 10000) throw new RuntimeException('Тираж должен быть от 1 до 10000 шт.');

        if ($format === 'Кастомный') {
            $w = max(0, (int)($input['width'] ?? 0));
            $h = max(0, (int)($input['height'] ?? 0));
            if ($w < 10 || $h < 10) throw new RuntimeException('Укажите корректный кастомный размер.');
        } else {
            $w = max(0, (int)($formatRow['width'] ?? 0));
            $h = max(0, (int)($formatRow['height'] ?? 0));
        }
        if ($w <= 0 || $h <= 0) throw new RuntimeException('Не удалось определить размер брошюры.');

        $side = (string)($input['binding_side'] ?? 'long');
        if (!in_array($side, ['long','short'], true)) $side = 'long';

        $binding = trim((string)($input['binding'] ?? ''));
        if ($binding !== '' && !$this->isAllowedBinding($binding)) {
            throw new RuntimeException('Недоступный тип скрепления.');
        }

        $blockPaper = $this->requirePaper($input['block_paper'] ?? '');
        $blockPrint = $this->requirePrintType($input['block_print'] ?? '');
        $blockLam = $this->normalizeLamination($input['block_lamination'] ?? '');

        $hasCover = filter_var($input['has_cover'] ?? false, FILTER_VALIDATE_BOOL);
        $coverPageCount = $hasCover ? 4 : 0;
        if (array_key_exists('total_pages', $input)) {
            $requestedTotalPages = max(0, (int)$input['total_pages']);
            if ($requestedTotalPages < 1 || $requestedTotalPages > 1000) {
                throw new RuntimeException('Общее количество страниц должно быть от 1 до 1000.');
            }
            if ($hasCover && $requestedTotalPages <= $coverPageCount) {
                throw new RuntimeException('При отдельной обложке укажите больше 4 страниц: 4 страницы относятся к обложке, остальные — к блоку.');
            }
            $pages = $requestedTotalPages - $coverPageCount;
        } else {
            // Backward compatibility for saved/API calculations from versions before dev.15.
            $pages = max(0, (int)($input['block_pages'] ?? 0));
            if ($pages < 1 || $pages > 1000) throw new RuntimeException('Количество страниц блока должно быть от 1 до 1000.');
            $requestedTotalPages = $pages + $coverPageCount;
        }
        $coverPaper = $hasCover ? $this->requirePaper($input['cover_paper'] ?? '') : '';
        $coverPrint = $hasCover ? $this->requirePrintType($input['cover_print'] ?? '') : '';
        $coverLam = $hasCover ? $this->normalizeLamination($input['cover_lamination'] ?? '') : '';

        $services = [];
        $seenServices = [];
        foreach ((array)($input['post_processing'] ?? []) as $raw) {
            if (is_string($raw)) {
                $name = trim($raw);
                $count = 1;
            } elseif (is_array($raw)) {
                $name = trim((string)($raw['name'] ?? ''));
                $count = max(1, (int)($raw['count'] ?? 1));
            } else continue;
            if ($name === '') continue;
            if (!$this->isAllowedAdditionalService($name)) {
                throw new RuntimeException('Недоступная дополнительная услуга: ' . $name);
            }
            if (isset($seenServices[$name])) continue;
            $seenServices[$name] = true;
            $row = (array)$this->postProcessing()[$name];
            $max = isset($row['maxPerPiece']) ? (int)$row['maxPerPiece'] : (isset($row['maxCorners']) ? (int)$row['maxCorners'] : 99);
            if ($max > 0) $count = min($count, $max);
            $services[] = ['name' => $name, 'count' => $count];
        }

        $logistics = [];
        foreach ((array)($input['logistics'] ?? []) as $name) {
            $name = trim((string)$name);
            if ($name === '') continue;
            $row = $this->logistics()[$name] ?? null;
            if (!is_array($row) || !$this->supportsModule($row, 'brochure')) {
                throw new RuntimeException('Недоступная логистика: ' . $name);
            }
            $logistics[] = $name;
        }

        $assemblyBinding = in_array($this->bindingKind($binding), ['staple','spring'], true);
        $requestedAssembly = !array_key_exists('assembly_enabled', $input) || filter_var($input['assembly_enabled'], FILTER_VALIDATE_BOOL);
        $assemblyEnabled = $assemblyBinding && ($isAdmin ? $requestedAssembly : true);

        return [
            'format' => $format,
            'closed_width' => $w,
            'closed_height' => $h,
            'quantity' => $quantity,
            'requested_total_pages' => $requestedTotalPages,
            'cover_page_count' => $coverPageCount,
            'requested_block_pages' => $pages,
            'binding_side' => $side,
            'binding' => $binding,
            'block_paper' => $blockPaper,
            'block_print' => $blockPrint,
            'block_lamination' => $blockLam,
            'has_cover' => $hasCover,
            'cover_paper' => $coverPaper,
            'cover_print' => $coverPrint,
            'cover_lamination' => $coverLam,
            'post_processing' => $services,
            'logistics' => array_values(array_unique($logistics)),
            'assembly_enabled' => $assemblyEnabled,
            'main_markup_percentage' => $isAdmin ? MarkupPolicy::manualPercent($input['main_markup_percentage'] ?? null) : null,
        ];
    }

    /** @return array{requested_block_pages:int,calculation_block_pages:int,adjusted:bool,divisor:int} */
    private function normalizePages(int $pages, string $binding, string $blockPrint): array
    {
        $isStaple = $this->bindingKind($binding) === 'staple';
        if ($isStaple && $pages % 4 !== 0) {
            throw new RuntimeException('Для брошюры на скобе количество полос должно быть кратно 4.');
        }

        // Пружина и нескреплённые изделия могут иметь произвольное количество полос.
        // Для двусторонней печати последний физический лист при нечётном числе полос
        // просто имеет пустую сторону; layout() сам учитывает это через ceil().
        return [
            'requested_block_pages' => $pages,
            'calculation_block_pages' => $pages,
            'adjusted' => false,
            'divisor' => $isStaple ? 4 : 1,
        ];
    }

    /** @return array<string,mixed> */
    private function layout(int $w, int $h, string $side, string $binding, int $blockPages, int $quantity, bool $hasCover, string $blockPrint, string $coverPrint): array
    {
        $spread = $side === 'short' ? ['width' => $w, 'height' => $h * 2] : ['width' => $w * 2, 'height' => $h];
        $spreadLayout = $this->customLayout((int)$spread['width'], (int)$spread['height']);
        $pageLayout = $this->customLayout($w, $h);
        $isStaple = $this->bindingKind($binding) === 'staple';

        $coverUnits = 0;
        $coverPieces = 0;
        if ($hasCover) {
            $coverUnits = $isStaple ? 1 : ($this->isSingleSided($coverPrint) ? 2 : 1);
            $coverPieces = $isStaple ? $spreadLayout['pieces'] : $pageLayout['pieces'];
        }

        $blockUnits = $isStaple
            ? (int)ceil($blockPages / 4)
            : ($this->isSingleSided($blockPrint) ? $blockPages : (int)ceil($blockPages / 2));
        $blockPieces = $isStaple ? $spreadLayout['pieces'] : $pageLayout['pieces'];
        $blockSheets = $blockPieces > 0 ? (int)ceil(($blockUnits * $quantity) / $blockPieces) : 0;
        $coverSheets = $coverPieces > 0 ? (int)ceil(($coverUnits * $quantity) / $coverPieces) : 0;

        return [
            'closed' => ['width' => $w, 'height' => $h],
            'spread' => $spread,
            'spread_layout' => $spreadLayout,
            'page_layout' => $pageLayout,
            'spread_fits' => $spreadLayout['pieces'] > 0,
            'page_fits' => $pageLayout['pieces'] > 0,
            'is_staple' => $isStaple,
            'block_units_per_copy' => $blockUnits,
            'cover_units_per_copy' => $coverUnits,
            'block_sheets' => $blockSheets,
            'cover_sheets' => $coverSheets,
            'block_lamination_sheets' => $blockSheets,
            'cover_lamination_sheets' => $coverSheets,
            'total_sheets' => $blockSheets + $coverSheets,
            'block_layout_pieces' => $blockPieces,
            'cover_layout_pieces' => $coverPieces,
            'cover_combined_with_block' => false,
            'original_block_sheets' => $blockSheets,
            'original_cover_sheets' => $coverSheets,
        ];
    }

    /** @param array<string,mixed> $layout @param array<string,mixed> $n @return array<string,mixed> */
    private function combineCoverWhenPossible(array $layout, array $n): array
    {
        $samePaper = $n['block_paper'] !== '' && $n['block_paper'] === $n['cover_paper'];
        $samePrint = $n['block_print'] !== '' && $n['block_print'] === $n['cover_print'];
        if (!$layout['is_staple'] && $samePaper && $samePrint && (int)$layout['page_layout']['pieces'] > 0) {
            $combinedPages = (int)$n['block_pages'] + 2;
            $combinedUnits = $this->isSingleSided((string)$n['block_print']) ? $combinedPages : (int)ceil($combinedPages / 2);
            $combinedSheets = (int)ceil(($combinedUnits * (int)$n['quantity']) / (int)$layout['page_layout']['pieces']);
            $layout['cover_combined_with_block'] = true;
            $layout['combined_units_per_copy'] = $combinedUnits;
            $layout['block_sheets'] = $combinedSheets;
            $layout['cover_sheets'] = 0;
            $layout['total_sheets'] = $combinedSheets;
        }
        return $layout;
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
        return ['pieces' => max($normal, $rotated), 'orientation' => $normal >= $rotated ? 'horizontal' : 'rotated'];
    }

    /** @return array<string,mixed> */
    private function printDetails(string $type, int $specificSheets, int $rangeSheets): array
    {
        if ($type === '' || $type === '0+0' || $specificSheets <= 0) {
            return [
                'range_key' => '0+0',
                'range_sheets' => $rangeSheets,
                'price_per_sheet' => 0.0,
                'total_cost' => 0.0,
                'description' => 'Без печати',
            ];
        }
        $rangeKey = $this->priceRangeKey($rangeSheets);
        $prices = (array)($this->config['PRINT_PRICES'][$type] ?? []);
        $baseType = null;
        $coefficient = null;
        if ($prices) {
            $price = (float)($prices[$rangeKey] ?? $prices['0-10'] ?? 0);
            $billedPrice = PrintTiers::effectivePrice($prices, $rangeKey, $rangeSheets);
            $description = "Диапазон {$rangeKey} по общим {$rangeSheets} листам";
        } else {
            $coefficient = (float)($this->config['PRINT_COEFFICIENTS'][$type] ?? 1);
            $baseType = str_ends_with($type, '+1') ? '4+4' : '4+0';
            $basePrices = (array)($this->config['PRINT_PRICES'][$baseType] ?? $this->config['PRINT_PRICES']['4+0'] ?? []);
            $scaled = array_map(static fn($v): float => (float)$v * $coefficient, $basePrices);
            $price = (float)($scaled[$rangeKey] ?? $scaled['0-10'] ?? 0);
            $billedPrice = PrintTiers::effectivePrice($scaled, $rangeKey, $rangeSheets);
            $description = "Коэффициент {$coefficient} от {$baseType}; диапазон {$rangeKey} по общим {$rangeSheets} листам";
        }
        return [
            'range_key' => $rangeKey,
            'range_sheets' => $rangeSheets,
            'price_per_sheet' => $price,
            'total_cost' => $price * $specificSheets,
            'billed_cost' => $billedPrice * $specificSheets,
            'description' => $description,
            'base_type' => $baseType,
            'coefficient' => $coefficient,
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
    private function adminPrint(string $type, array $details): array
    {
        return [
            'type' => $type,
            'range_key' => $details['range_key'],
            'range_sheets' => $details['range_sheets'],
            'price_per_sheet' => $this->money((float)$details['price_per_sheet']),
            'cost' => $this->money((float)$details['total_cost']),
            'description' => (string)$details['description'],
        ];
    }

    /** @return array<string,mixed> */
    private function laminationCost(string $name, int $sheets): array
    {
        $row = $this->postProcessing()[$name] ?? null;
        if (!is_array($row) || ($row['group'] ?? null) !== 'lamination' || !$this->supportsModule($row, 'brochure')) {
            throw new RuntimeException('Ламинация не найдена: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        return [
            'name' => $name,
            'sheets' => $sheets,
            'price_per_sheet' => $this->money($price),
            'cost' => $this->money($price * $sheets),
            'description' => "{$sheets} лист. × {$price} ₽",
        ];
    }

    /** @return array<string,mixed> */
    private function bindingCost(string $name, int $quantity): array
    {
        $row = $this->postProcessing()[$name] ?? null;
        if (!is_array($row) || !$this->isAllowedBinding($name)) {
            throw new RuntimeException('Скрепление не найдено: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        $unit = (string)($row['unit'] ?? 'шт');
        return [
            'name' => $name,
            'kind' => $this->bindingKind($name, $row),
            'quantity' => $quantity,
            'unit' => $unit,
            'price_per_piece' => $this->money($price),
            'cost' => $this->money($price * $quantity),
            'description' => "{$quantity} {$unit} × {$price} ₽",
        ];
    }

    /** @return array<string,mixed> */
    private function serviceCost(string $name, int $count, int $quantity, string $format, int $width, int $height): array
    {
        $row = $this->postProcessing()[$name] ?? null;
        if (!is_array($row) || !$this->isAllowedAdditionalService($name)) {
            throw new RuntimeException('Услуга не найдена: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        $type = (string)($row['type'] ?? 'fixed');
        $unit = (string)($row['unit'] ?? 'шт');
        if ($type === 'per_sheet') {
            $pieces = $format === 'Кастомный'
                ? max(1, $this->customLayout($width, $height)['pieces'])
                : max(1, (int)(($this->productFormats()[$format]['pieces'] ?? 1)));
            $sheets = (int)ceil($quantity / $pieces);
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
            'type' => $type,
            'count' => $count,
            'unit' => $unit,
            'cost' => $this->money($cost),
            'description' => $description,
        ];
    }

    /** @return array<string,mixed> */
    private function logisticsCost(string $name, int $quantity): array
    {
        $row = $this->logistics()[$name] ?? null;
        if (!is_array($row) || !$this->supportsModule($row, 'brochure')) {
            throw new RuntimeException('Логистическая услуга не найдена: ' . $name);
        }
        $price = max(0.0, (float)($row['price'] ?? 0));
        $type = (string)($row['type'] ?? 'fixed');
        $cost = $type === 'per_piece' ? $price * $quantity : $price;
        return [
            'name' => $name,
            'cost' => $this->money($cost),
            'description' => $type === 'per_piece' ? "{$name} ({$quantity} шт.)" : $name,
        ];
    }

    private function markupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->config['MARKUP_THRESHOLDS'] ?? []));
    }

    /** @param array<int,array<string,mixed>> $items @return array<string,mixed> */


    private function isSingleSided(string $type): bool
    {
        return $type === '1+0' || $type === '4+0';
    }

    private function bindingKind(string $name, ?array $row = null): string
    {
        if ($name === '') return 'none';
        $row ??= (array)($this->postProcessing()[$name] ?? []);
        $kind = (string)($row['bindingKind'] ?? $row['bindingType'] ?? '');
        if ($kind !== '') return $kind;
        if (str_contains($name, 'Скоб') || str_contains($name, 'скоб')) return 'staple';
        if (str_contains($name, 'Пруж') || str_contains($name, 'пруж')) return 'spring';
        return 'other';
    }

    private function isAllowedBinding(string $name): bool
    {
        $row = $this->postProcessing()[$name] ?? null;
        return is_array($row)
            && $this->supportsModule($row, 'brochure')
            && ($row['group'] ?? null) !== 'lamination'
            && ($row['type'] ?? null) === 'per_piece'
            && empty($row['inputRequired']);
    }

    private function isAllowedAdditionalService(string $name): bool
    {
        $row = $this->postProcessing()[$name] ?? null;
        return is_array($row)
            && $this->supportsModule($row, 'brochure')
            && ($row['group'] ?? null) !== 'lamination'
            && !$this->isAllowedBinding($name);
    }

    private function normalizeLamination(mixed $value): string
    {
        $name = trim((string)$value);
        if ($name === '') return '';
        $row = $this->postProcessing()[$name] ?? null;
        if (!is_array($row) || ($row['group'] ?? null) !== 'lamination' || !$this->supportsModule($row, 'brochure')) {
            throw new RuntimeException('Недоступная ламинация.');
        }
        return $name;
    }

    private function requirePaper(mixed $value): string
    {
        $name = trim((string)$value);
        if ($name === '' || !array_key_exists($name, $this->paperTypes())) throw new RuntimeException('Не выбрана бумага.');
        return $name;
    }

    private function paperPrice(string $name): float
    {
        return max(0.0, (float)($this->paperTypes()[$name] ?? 0));
    }

    private function requirePrintType(mixed $value): string
    {
        $type = trim((string)$value);
        if ($type === '' || $type === '0+0') throw new RuntimeException('Не выбрана красочность.');
        if (!array_key_exists($type, (array)($this->config['PRINT_PRICES'] ?? [])) && !array_key_exists($type, (array)($this->config['PRINT_COEFFICIENTS'] ?? []))) {
            throw new RuntimeException('Недоступная красочность: ' . $type);
        }
        return $type;
    }

    /** @param array<string,mixed> $row */
    private function supportsModule(array $row, string $module): bool
    {
        return in_array($module, array_map('strval', (array)($row['modules'] ?? [])), true);
    }

    /** @return array<string,mixed> */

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

    private function productFormats(): array { return (array)($this->config['SERVICES']['PRODUCT_FORMATS'] ?? []); }
    /** @return array<string,mixed> */
    private function postProcessing(): array { return (array)($this->config['SERVICES']['POST_PROCESSING'] ?? []); }
    /** @return array<string,mixed> */
    private function logistics(): array { return (array)($this->config['SERVICES']['LOGISTICS'] ?? []); }
    /** @return array<string,mixed> */
    private function paperTypes(): array { return (array)($this->config['PAPER_TYPES'] ?? []); }

    private function roundUp(float $value, float $step): float { return $step > 0 ? ceil(round($value / $step, 6)) * $step : $value; }
    private function money(float $value): float { return round($value + 0.0000001, 2); }
    private function percent(float $value): float { return round($value + 0.0000001, 1); }
}
