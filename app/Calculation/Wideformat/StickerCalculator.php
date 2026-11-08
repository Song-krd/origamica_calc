<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

use CalcV2\Calculation\ExtraServices;
use CalcV2\Calculation\ModuleCalculator;
use RuntimeException;

/**
 * Серверный порт legacy sticker-module.js.
 *
 * Особенность модуля: стоимость считается по оплачиваемой площади печати,
 * а раскладка стикеров нужна для определения количества на фиксированном
 * полотне заданной ширины. Предложение выбирается по приоритету, затем цене.
 */
final class StickerCalculator implements ModuleCalculator
{
    /** @var array<string,mixed> */
    private array $config;
    private WideformatCore $core;
    private string $moduleId = 'stickers';

    /** @param array<string,mixed> $config */
    public function __construct(array $config)
    {
        $this->config = $config;
        $this->core = new WideformatCore($config);
    }

    /** @return array<string,mixed> */
    public function meta(bool $isAdmin = false): array
    {
        $module = $this->core->moduleConfig($this->moduleId);
        $calc = $this->core->calculationConfig();
        $defaults = is_array($module['defaults'] ?? null) ? $module['defaults'] : [];
        $materials = [];
        foreach ($this->core->availableMaterialTypes($this->moduleId) as $material) {
            $id = (string)$material['id'];
            if (!$this->activeOffers($this->core->material($this->moduleId,$id) ?? [])) continue;
            $materials[] = [
                'id' => $id,
                'label' => (string)$material['label'],
                'group' => (string)($material['group'] ?? 'Плёнка'),
                'qualities' => $this->activeQualities($id),
            ];
        }

        $meta = [
            'module' => 'stickers',
            'engine_module' => $this->moduleId,
            'title' => (string)($module['name'] ?? 'Печать стикеров'),
            'materials' => $materials,
            'defaults' => [
                'calculation_mode' => 'area',
                'print_area_m2' => WideformatCore::num($defaults['print_area_m2'] ?? 1, 1),
                'min_area_m2' => WideformatCore::num($defaults['min_area_m2'] ?? 0.5, 0.5),
                'area_step_m2' => WideformatCore::num($defaults['area_step_m2'] ?? 0.1, 0.1),
                'required_quantity' => max(1, (int)($defaults['required_quantity'] ?? 100)),
                'sticker_width_mm' => WideformatCore::num($defaults['sticker_width_mm'] ?? 50, 50),
                'sticker_height_mm' => WideformatCore::num($defaults['sticker_height_mm'] ?? 50, 50),
                'sticker_gap_mm' => WideformatCore::num($defaults['sticker_gap_mm'] ?? 2.5, 2.5),
                'roll_width_mm' => WideformatCore::num($defaults['roll_width_mm'] ?? 1000, 1000),
                'small_sticker_limit_mm' => WideformatCore::num($defaults['small_sticker_limit_mm'] ?? 20, 20),
            ],
            'extra_options' => [
                [
                    'id' => 'extra_lamination',
                    'label' => 'Доп. ламинация',
                    'materials' => ['sticker_white'],
                    'qualities' => ['eco'],
                    'hint' => 'Доступно только для белой плёнки на экосольвенте.',
                ],
                [
                    'id' => 'lak_folga',
                    'label' => 'Лак / фольга',
                    'materials' => ['sticker_white', 'sticker_clear'],
                    'quality_prefix' => 'uv',
                    'hint' => 'Доступно только для белой/прозрачной плёнки на УФ-печати.',
                ],
            ],
            'rounding_step' => WideformatCore::num($calc['selling_round_step'] ?? ($calc['round_step'] ?? 50), 50),
            'logistics' => ExtraServices::meta($this->config, 'stickers'),
        ];

        if ($isAdmin) {
            $meta['supplier'] = ['id' => '','label' => 'Автоматически: приоритет → цена'];
            $meta['markup_slider'] = (array)($calc['markup_slider'] ?? ['min' => 0, 'max' => 150, 'step' => 1]);
        }
        return $meta;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $n = $this->normalize($input, $isAdmin);
        $material = $this->core->material($this->moduleId, $n['material_id']);
        if (!$material) throw new RuntimeException('Материал стикеров не найден.');

        if (($material['enabled'] ?? true) === false) throw new RuntimeException('Материал выключен.');
        $offers = array_values(array_filter($this->activeOffers($material), static fn(array $row): bool => array_key_exists($n['quality_id'], $row['print']['price_m2'] ?? [])));
        usort($offers, function(array $a, array $b) use ($n): int {
            $sa=$this->core->supplier((string)$a['supplier_id']);
            $sb=$this->core->supplier((string)$b['supplier_id']);
            return ($sa['priority'] ?? 0) <=> ($sb['priority'] ?? 0)
                ?: $this->offerCost($a,$n) <=> $this->offerCost($b,$n);
        });
        $offer=$offers[0] ?? null;
        if (!$offer) throw new RuntimeException('Нет активного предложения для выбранного качества.');
        $supplierId=(string)$offer['supplier_id'];
        if (isset($offer['tech']['sticker_roll_width_mm'])) $n['roll_width_mm']=max(1,WideformatCore::num($offer['tech']['sticker_roll_width_mm']));

        $prices = is_array($offer['print']['price_m2'] ?? null) ? $offer['print']['price_m2'] : [];
        if (!array_key_exists($n['quality_id'], $prices)) throw new RuntimeException('Выбранное качество недоступно для материала.');
        $priceM2 = WideformatCore::num($prices[$n['quality_id']] ?? 0);

        $layout = $n['calculation_mode'] === 'quantity'
            ? $this->layoutByQuantity($n)
            : $this->layoutByArea($n);

        $area = WideformatCore::num($layout['area_m2'] ?? 0);
        $printCost = $area * $priceM2;
        $extras = $this->extraItems($n, $layout);
        $extraCost = array_reduce($extras, fn(float $sum, array $item): float => $sum + WideformatCore::num($item['cost'] ?? 0), 0.0);
        $rawCost = $printCost + $extraCost;
        $calc = $this->core->calculationConfig();
        $cost = WideformatCore::roundUp($rawCost, WideformatCore::num($calc['cost_round_step'] ?? 5, 5));
        $count = max(0, (int)($layout['count'] ?? 0));
        $commercial = $this->core->withExtraServices($this->core->commercialPrice($cost, $n['custom_markup_percent']), $cost, $n['logistics'], 'stickers', $count);
        $serviceItems = (array)$commercial['extra_services'];
        $serviceCost = (float)$commercial['extra_services_cost'];
        unset($commercial['extra_services']);

        $supplier = $this->core->supplier($supplierId) ?? [];
        $leadTime = WideformatCore::num($offer['print']['lead_time_days'] ?? ($supplier['default_lead_time_days'] ?? 0));
        $qualityLabel = $this->core->qualityLabel($this->moduleId, $n['quality_id']);
        $selling = WideformatCore::num($commercial['selling_price'] ?? 0);

        $result = [
            'module' => 'stickers',
            'title' => 'Печать стикеров',
            'selection' => [
                'material_id' => $n['material_id'],
                'material' => (string)($material['name'] ?? $n['material_id']),
                'quality_id' => $n['quality_id'],
                'quality' => $qualityLabel,
                'calculation_mode' => $n['calculation_mode'],
                'calculation_mode_label' => $n['calculation_mode'] === 'quantity' ? 'По количеству' : 'По площади',
                'area_m2' => $this->money($area),
                'sticker_width_mm' => $n['sticker_width_mm'],
                'sticker_height_mm' => $n['sticker_height_mm'],
                'requested_quantity' => $n['calculation_mode'] === 'quantity' ? $n['required_quantity'] : null,
                'count' => $count,
                'extras' => array_values(array_map(static fn(array $item): array => [
                    'id' => (string)$item['id'],
                    'label' => (string)$item['label'],
                ], $extras)),
                'logistics' => $n['logistics'],
            ],
            'layout' => $this->publicLayout($layout),
            'selling_price' => $this->money($selling),
            'price_per_sticker' => $this->money($count > 0 ? max(0.0, $selling - $serviceCost) / $count : 0),
            'logistics_included' => $n['logistics'] !== [],
            'logistics_details' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'client_price' => $this->money((float)$x['cost'])], $serviceItems),
            'lead_time_days' => $leadTime,
        ];

        if ($isAdmin) {
            $costs = [
                'print_cost' => $printCost,
                'extra_cost' => $extraCost,
                'supplier_cost_raw' => $rawCost,
                'supplier_cost' => $cost,
                'cost_round_step' => WideformatCore::num($calc['cost_round_step'] ?? 5, 5),
                'selling_round_step' => WideformatCore::num($calc['selling_round_step'] ?? ($calc['round_step'] ?? 50), 50),
                'manager_price_raw' => WideformatCore::num($commercial['selling_price_raw'] ?? 0),
                'manager_price' => WideformatCore::num($commercial['selling_price'] ?? 0),
            ] + $commercial;
            $result['admin'] = [
                'supplier' => [
                    'id' => $supplierId,
                    'name' => (string)($supplier['name'] ?? $supplierId),
                    'lead_time_days' => $leadTime,
                ],
                'offer' => [
                    'code' => (string)($offer['code'] ?? ''),
                    'name' => (string)($offer['name'] ?? ($material['name'] ?? '')),
                    'roll_width_mm' => $n['roll_width_mm'],
                ],
                'quality' => [
                    'id' => $n['quality_id'],
                    'name' => $qualityLabel,
                    'price_m2' => $priceM2,
                ],
                'layout' => $layout,
                'extras' => array_values(array_map(fn(array $item): array => $this->moneyArray($item), $extras)),
                'logistics' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'cost' => $this->money((float)$x['cost']), 'description' => (string)$x['description']], $serviceItems),
                'costs' => $this->moneyArray($costs),
            ];
        }

        return $result;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input, bool $isAdmin): array
    {
        $module = $this->core->moduleConfig($this->moduleId);
        $defaults = is_array($module['defaults'] ?? null) ? $module['defaults'] : [];
        $materialId = (string)($input['material_id'] ?? ($input['materialTypeId'] ?? ''));
        if ($materialId === '' || $this->core->material($this->moduleId, $materialId) === null) throw new RuntimeException('Не выбран материал.');

        $qualityId = (string)($input['quality_id'] ?? ($input['qualityId'] ?? ''));
        $qualities = array_column($this->activeQualities($materialId), 'id');
        if ($qualityId === '' || !in_array($qualityId, $qualities, true)) throw new RuntimeException('Не выбрано доступное качество печати.');

        $mode = (string)($input['calculation_mode'] ?? ($input['calculationMode'] ?? 'area'));
        if (!in_array($mode, ['area', 'quantity'], true)) $mode = 'area';

        $minArea = max(0.01, WideformatCore::num($defaults['min_area_m2'] ?? 0.5, 0.5));
        $areaStep = max(0.01, WideformatCore::num($defaults['area_step_m2'] ?? 0.1, 0.1));
        $area = WideformatCore::num($input['print_area_m2'] ?? ($input['printAreaM2'] ?? ($defaults['print_area_m2'] ?? 1)), 1);
        $required = max(1, (int)ceil(WideformatCore::num($input['required_quantity'] ?? ($input['requiredQuantity'] ?? ($defaults['required_quantity'] ?? 100)), 100)));
        $width = max(1, WideformatCore::num($input['sticker_width_mm'] ?? ($input['stickerWidthMm'] ?? ($defaults['sticker_width_mm'] ?? 50)), 50));
        $height = max(1, WideformatCore::num($input['sticker_height_mm'] ?? ($input['stickerHeightMm'] ?? ($defaults['sticker_height_mm'] ?? 50)), 50));
        $gap = max(0, WideformatCore::num($defaults['sticker_gap_mm'] ?? 2.5, 2.5));
        $roll = max(1, WideformatCore::num($defaults['roll_width_mm'] ?? 1000, 1000));
        $customMarkup = $isAdmin ? $this->core->normalizeCustomMarkupPercent($input['main_markup_percentage'] ?? null) : null;

        $extraLaminationAllowed = $materialId === 'sticker_white' && $qualityId === 'eco';
        $lakAllowed = in_array($materialId, ['sticker_white', 'sticker_clear'], true) && str_starts_with($qualityId, 'uv');

        return [
            'material_id' => $materialId,
            'quality_id' => $qualityId,
            'calculation_mode' => $mode,
            'print_area_m2' => $area,
            'min_area_m2' => $minArea,
            'area_step_m2' => $areaStep,
            'required_quantity' => $required,
            'sticker_width_mm' => $width,
            'sticker_height_mm' => $height,
            'gap_mm' => $gap,
            'roll_width_mm' => $roll,
            'extra_lamination' => $extraLaminationAllowed && !empty($input['extra_lamination']),
            'lak_folga' => $lakAllowed && !empty($input['lak_folga']),
            'small_sticker_limit_mm' => WideformatCore::num($defaults['small_sticker_limit_mm'] ?? 20, 20),
            'extra_lamination_price_m2' => WideformatCore::num($defaults['extra_lamination_price_m2'] ?? 600, 600),
            'small_sticker_surcharge_m2' => WideformatCore::num($defaults['small_sticker_surcharge_m2'] ?? 200, 200),
            'lak_folga_price_m2' => WideformatCore::num($defaults['lak_folga_price_m2'] ?? 1000, 1000),
            'custom_markup_percent' => $customMarkup,
            'logistics' => ExtraServices::normalizeSelection($input['logistics'] ?? [], $this->config, 'stickers'),
        ];
    }

    private function offerCost(array $offer, array $params): float
    {
        if (isset($offer['tech']['sticker_roll_width_mm'])) {
            $params['roll_width_mm'] = max(1, WideformatCore::num($offer['tech']['sticker_roll_width_mm']));
        }
        $layout = $params['calculation_mode'] === 'quantity' ? $this->layoutByQuantity($params) : $this->layoutByArea($params);
        $cost = $layout['area_m2'] * $offer['print']['price_m2'][$params['quality_id']];
        foreach ($this->extraItems($params, $layout) as $extra) {
            $cost += $extra['cost'];
        }
        return (float)$cost;
    }

    private function activeOffers(array $material): array
    {
        return array_values(array_filter($this->core->materialOffers($material), function(array $offer): bool {
            $supplier = $this->core->supplier((string)($offer['supplier_id'] ?? ''));
            return $supplier !== null && ($supplier['enabled'] ?? true) !== false;
        }));
    }

    private function activeQualities(string $materialId): array
    {
        $ids = [];
        foreach ($this->activeOffers($this->core->material($this->moduleId, $materialId) ?? []) as $offer) {
            foreach (array_keys($offer['print']['price_m2'] ?? []) as $id) {
                $ids[$id] = true;
            }
        }
        return array_map(fn(string $id): array => ['id' => $id, 'label' => $this->core->qualityLabel($this->moduleId, $id)], array_keys($ids));
    }

    /** @param array<string,mixed> $n @return array<string,mixed> */
    private function layoutByArea(array $n): array
    {
        $inputArea = max($n['min_area_m2'], WideformatCore::num($n['print_area_m2'], 1));
        $area = $this->roundAreaUp($inputArea, $n['min_area_m2'], $n['area_step_m2']);
        $feed = $area * 1000000 / $n['roll_width_mm'];
        $normal = $this->gridByArea($n['roll_width_mm'], $feed, $n['sticker_width_mm'], $n['sticker_height_mm'], $n['gap_mm'], false);
        $rotated = $this->gridByArea($n['roll_width_mm'], $feed, $n['sticker_height_mm'], $n['sticker_width_mm'], $n['gap_mm'], true);
        $best = ($rotated['count'] ?? 0) > ($normal['count'] ?? 0) ? $rotated : $normal;
        return $best + [
            'mode' => 'area',
            'mode_label' => 'По площади',
            'input_area_m2' => $inputArea,
            'area_m2' => $area,
            'min_area_m2' => $n['min_area_m2'],
            'min_area_applied' => WideformatCore::num($n['print_area_m2'], 0) < $n['min_area_m2'],
            'roll_width_mm' => $n['roll_width_mm'],
            'feed_length_mm' => $feed,
            'sticker_width_mm' => $n['sticker_width_mm'],
            'sticker_height_mm' => $n['sticker_height_mm'],
            'gap_mm' => $n['gap_mm'],
            'requested_quantity' => null,
            'extra_quantity' => 0,
        ];
    }

    /** @param array<string,mixed> $n @return array<string,mixed> */
    private function layoutByQuantity(array $n): array
    {
        $options = [
            'roll_width_mm' => $n['roll_width_mm'],
            'sticker_width_mm' => $n['sticker_width_mm'],
            'sticker_height_mm' => $n['sticker_height_mm'],
            'gap_mm' => $n['gap_mm'],
            'required_quantity' => $n['required_quantity'],
            'min_area_m2' => $n['min_area_m2'],
            'area_step_m2' => $n['area_step_m2'],
        ];
        $normal = $this->finalizeQuantityLayout(
            $this->gridByQuantity($n['roll_width_mm'], $n['sticker_width_mm'], $n['sticker_height_mm'], $n['gap_mm'], $n['required_quantity'], false),
            $options
        );
        $rotated = $this->finalizeQuantityLayout(
            $this->gridByQuantity($n['roll_width_mm'], $n['sticker_height_mm'], $n['sticker_width_mm'], $n['gap_mm'], $n['required_quantity'], true),
            $options
        );
        $candidates = array_values(array_filter([$normal, $rotated], static fn(array $item): bool => ($item['columns'] ?? 0) > 0 && ($item['rows'] ?? 0) > 0));
        usort($candidates, static function(array $a, array $b): int {
            $cmp = ($a['area_m2'] <=> $b['area_m2']);
            if ($cmp !== 0) return $cmp;
            $cmp = ($b['count'] <=> $a['count']);
            if ($cmp !== 0) return $cmp;
            $cmp = ($a['raw_area_m2'] <=> $b['raw_area_m2']);
            if ($cmp !== 0) return $cmp;
            return ((int)$a['rotated']) <=> ((int)$b['rotated']);
        });
        $best = $candidates[0] ?? $normal;
        return $best + [
            'mode' => 'quantity',
            'mode_label' => 'По количеству',
            'input_area_m2' => $best['area_m2'] ?? $n['min_area_m2'],
            'min_area_m2' => $n['min_area_m2'],
            'roll_width_mm' => $n['roll_width_mm'],
            'sticker_width_mm' => $n['sticker_width_mm'],
            'sticker_height_mm' => $n['sticker_height_mm'],
            'gap_mm' => $n['gap_mm'],
            'requested_quantity' => $n['required_quantity'],
            'extra_quantity' => max(0, (int)($best['count'] ?? 0) - $n['required_quantity']),
        ];
    }

    /** @return array<string,mixed> */
    private function gridByArea(float $roll, float $feed, float $width, float $height, float $gap, bool $rotated): array
    {
        $cellWidth = $width + $gap;
        $cellHeight = $height + $gap;
        $columns = max(0, (int)floor((($roll - $gap) + 0.0001) / $cellWidth));
        $rows = max(0, (int)floor((($feed - $gap) + 0.0001) / $cellHeight));
        return [
            'rotated' => $rotated,
            'cell_width_mm' => $cellWidth,
            'cell_height_mm' => $cellHeight,
            'sticker_draw_width_mm' => $width,
            'sticker_draw_height_mm' => $height,
            'columns' => $columns,
            'rows' => $rows,
            'count' => $columns * $rows,
        ];
    }

    /** @return array<string,mixed> */
    private function gridByQuantity(float $roll, float $width, float $height, float $gap, int $required, bool $rotated): array
    {
        $cellWidth = $width + $gap;
        $cellHeight = $height + $gap;
        $columns = max(0, (int)floor((($roll - $gap) + 0.0001) / $cellWidth));
        $rows = $columns > 0 ? (int)ceil($required / $columns) : 0;
        $feed = $rows > 0 ? $rows * $height + ($rows + 1) * $gap : 0;
        return [
            'rotated' => $rotated,
            'cell_width_mm' => $cellWidth,
            'cell_height_mm' => $cellHeight,
            'sticker_draw_width_mm' => $width,
            'sticker_draw_height_mm' => $height,
            'columns' => $columns,
            'rows' => $rows,
            'count' => $columns * $rows,
            'feed_length_mm' => $feed,
            'raw_area_m2' => $roll * $feed / 1000000,
        ];
    }

    /** @param array<string,mixed> $layout @param array<string,mixed> $options @return array<string,mixed> */
    private function finalizeQuantityLayout(array $layout, array $options): array
    {
        $rawArea = WideformatCore::num($layout['raw_area_m2'] ?? 0);
        $area = $this->roundAreaUp(max($options['min_area_m2'], $rawArea), $options['min_area_m2'], $options['area_step_m2']);
        $feed = $area * 1000000 / $options['roll_width_mm'];
        $paidRows = ($layout['columns'] ?? 0) > 0
            ? (int)floor(($feed + 0.0001) / max(0.0001, WideformatCore::num($layout['cell_height_mm'] ?? 0.0001, 0.0001)))
            : 0;
        $rows = max((int)($layout['rows'] ?? 0), $paidRows);
        return array_replace($layout, [
            'area_m2' => $area,
            'raw_area_m2' => $rawArea,
            'raw_feed_length_mm' => $layout['feed_length_mm'] ?? 0,
            'raw_rows' => $layout['rows'] ?? 0,
            'min_area_applied' => $rawArea < $options['min_area_m2'],
            'feed_length_mm' => $feed,
            'rows' => $rows,
            'count' => (int)($layout['columns'] ?? 0) * $rows,
        ]);
    }

    /** @param array<string,mixed> $n @param array<string,mixed> $layout @return list<array<string,mixed>> */
    private function extraItems(array $n, array $layout): array
    {
        $area = WideformatCore::num($layout['area_m2'] ?? 0);
        $items = [];
        if ($n['extra_lamination']) {
            $items[] = [
                'id' => 'sticker_extra_lamination', 'label' => 'Доп. ламинация', 'unit' => 'м²',
                'area_m2' => $area, 'price_m2' => $n['extra_lamination_price_m2'],
                'cost' => $area * $n['extra_lamination_price_m2'],
            ];
        }
        if ($n['lak_folga']) {
            $items[] = [
                'id' => 'sticker_lak_folga', 'label' => 'Лак / фольга', 'unit' => 'м²',
                'area_m2' => $area, 'price_m2' => $n['lak_folga_price_m2'],
                'cost' => $area * $n['lak_folga_price_m2'],
            ];
        }
        if ($n['sticker_width_mm'] < $n['small_sticker_limit_mm'] || $n['sticker_height_mm'] < $n['small_sticker_limit_mm']) {
            $items[] = [
                'id' => 'sticker_small_surcharge', 'label' => 'Доплата за мелкий стикер', 'unit' => 'м²',
                'area_m2' => $area, 'price_m2' => $n['small_sticker_surcharge_m2'],
                'cost' => $area * $n['small_sticker_surcharge_m2'],
                'details' => 'Одна из сторон меньше ' . $this->formatNumber($n['small_sticker_limit_mm']) . ' мм',
            ];
        }
        return $items;
    }

    /** @param array<string,mixed> $layout @return array<string,mixed> */
    private function publicLayout(array $layout): array
    {
        $keys = [
            'mode','mode_label','input_area_m2','area_m2','min_area_m2','min_area_applied','roll_width_mm','feed_length_mm',
            'sticker_width_mm','sticker_height_mm','gap_mm','cell_width_mm','cell_height_mm','sticker_draw_width_mm','sticker_draw_height_mm',
            'columns','rows','count','rotated','requested_quantity','extra_quantity','raw_area_m2'
        ];
        $out = [];
        foreach ($keys as $key) if (array_key_exists($key, $layout)) $out[$key] = $layout[$key];
        return $out;
    }

    private function roundAreaUp(float $area, float $min, float $step): float
    {
        $source = max($min, $area);
        return ceil(($source - 1e-9) / $step) * $step;
    }

    /** @param array<string,mixed> $values @return array<string,mixed> */
    private function moneyArray(array $values): array
    {
        $out = [];
        foreach ($values as $key => $value) $out[$key] = is_numeric($value) ? $this->money((float)$value) : $value;
        return $out;
    }

    private function money(float $value): float { return round($value, 2); }

    private function formatNumber(float $value): string
    {
        $rounded = round($value, 2);
        return rtrim(rtrim(number_format($rounded, 2, '.', ''), '0'), '.');
    }
}
