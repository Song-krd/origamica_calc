<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

require_once __DIR__ . '/../ExtraServices.php';

use CalcV2\Calculation\ExtraServices;
use RuntimeException;

final class BannerCalculator
{
    /** @var array<string,mixed> */
    private array $config;
    private WideformatCore $core;
    private string $moduleId = 'banner';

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
        $materials = [];
        foreach ($this->core->availableMaterialTypes($this->moduleId) as $material) {
            $id = $material['id'];
            $row = [
                'id' => $id,
                'label' => $material['label'],
                'group' => $material['group'],
                'qualities' => $this->core->availableQualities($this->moduleId, $id),
                'laminations' => $this->core->laminationTypes($this->moduleId, $id),
            ];
            if ($isAdmin) {
                $bySupplier = [];
                foreach ($this->core->suppliers() as $supplier) {
                    $sid = (string)$supplier['id'];
                    if (!$this->core->availableMaterialTypes($this->moduleId, $sid)) continue;
                    $mats = $this->core->availableMaterialTypes($this->moduleId, $sid);
                    if (!array_filter($mats, static fn(array $m): bool => $m['id'] === $id)) continue;
                    $bySupplier[$sid] = [
                        'qualities' => $this->core->availableQualities($this->moduleId, $id, $sid),
                        'laminations' => $this->core->laminationTypes($this->moduleId, $id, $sid),
                    ];
                }
                $row['by_supplier'] = $bySupplier;
            }
            $materials[] = $row;
        }

        $operations = [];
        foreach ($this->core->operations($this->moduleId) as $op) {
            $operations[] = [
                'id' => (string)$op['id'],
                'label' => (string)($op['name'] ?? $op['id']),
                'input_type' => (string)($op['input_type'] ?? 'checkbox'),
            ];
        }

        $meta = [
            'module' => 'banner',
            'engine_module' => $this->moduleId,
            'title' => (string)($module['name'] ?? 'Баннеры'),
            'materials' => $materials,
            'operations' => $operations,
            'defaults' => [
                'width_mm' => (float)($calc['default_width_mm'] ?? 1000),
                'height_mm' => (float)($calc['default_height_mm'] ?? 1000),
                'quantity' => (int)($module['defaults']['quantity'] ?? ($calc['default_quantity'] ?? 1)),
                'supplier_mode' => (string)($module['defaults']['supplier_mode'] ?? 'auto_cheapest'),
            ],
            'limits' => [
                'min_width_mm' => (float)($calc['min_width_mm'] ?? 1),
                'min_height_mm' => (float)($calc['min_height_mm'] ?? 1),
                'max_width_mm' => (float)($calc['max_width_mm'] ?? 100000),
                'max_height_mm' => (float)($calc['max_height_mm'] ?? 100000),
                'max_quantity' => (int)($calc['max_quantity'] ?? 10000),
            ],
            'rounding_step' => (float)($calc['selling_round_step'] ?? ($calc['round_step'] ?? 50)),
            'logistics' => ExtraServices::meta($this->config, 'banner'),
            'luvers_step_mm' => (float)($module['defaults']['luvers_step_mm'] ?? 300),
            'postprocessing_sides' => array_values((array)($module['postprocessing_sides'] ?? [])),
        ];

        if ($isAdmin) {
            $uiModes = (array)($this->config['ui']['supplier_modes'] ?? []);
            $meta['supplier_modes'] = array_values(array_map(static fn(array $row): array => [
                'id' => (string)($row['id'] ?? ''),
                'label' => (string)($row['label'] ?? ($row['id'] ?? '')),
            ], array_filter($uiModes, 'is_array')));
            $meta['suppliers'] = array_values(array_map(static fn(array $row): array => [
                'id' => (string)$row['id'],
                'label' => (string)($row['name'] ?? $row['id']),
                'lead_time_days' => (float)($row['default_lead_time_days'] ?? 0),
            ], $this->core->suppliers()));
            $meta['markup_slider'] = (array)($calc['markup_slider'] ?? ['min' => 0, 'max' => 150, 'step' => 1]);
        }
        return $meta;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $n = $this->normalize($input, $isAdmin);
        $calculation = $this->core->calculate($this->moduleId, $n);
        $selected = $calculation['selected'] ?? null;
        if (!is_array($selected)) {
            $reasons = [];
            foreach ((array)($calculation['unavailable'] ?? []) as $row) {
                if (is_array($row) && !empty($row['reason'])) $reasons[] = (string)$row['reason'];
            }
            throw new RuntimeException($reasons ? implode('; ', array_values(array_unique($reasons))) : 'Не удалось подобрать вариант печати.');
        }

        $post = array_values(array_map(fn(array $item): array => $this->publicPostItem($item), (array)($selected['postprocessing'] ?? [])));
        $selling = (float)($selected['costs']['manager_price'] ?? 0);
        $qty = (int)($selected['dimensions']['quantity'] ?? $n['quantity']);
        $extraItems = (array)($selected['extra_services'] ?? []);
        $extraCost = (float)($selected['costs']['extra_services_cost'] ?? 0);
        $result = [
            'module' => 'banner',
            'title' => 'Баннеры',
            'selection' => [
                'material_id' => (string)$selected['material']['id'],
                'material' => (string)$selected['material']['name'],
                'quality_id' => (string)$selected['quality']['id'],
                'quality' => (string)$selected['quality']['name'],
                'width_mm' => (float)$selected['dimensions']['width_mm'],
                'height_mm' => (float)$selected['dimensions']['height_mm'],
                'quantity' => $qty,
                'post_processing' => $post,
                'logistics' => $n['extraServices'],
            ],
            'selling_price' => $this->money($selling),
            'price_per_piece' => $this->money($qty > 0 ? max(0.0, $selling - $extraCost) / $qty : 0),
            'logistics_included' => $n['extraServices'] !== [],
            'logistics_details' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'client_price' => $this->money((float)$x['cost'])], $extraItems),
            'lead_time_days' => (float)($selected['supplier']['lead_time_days'] ?? 0),
        ];

        if ($isAdmin) {
            $result['admin'] = [
                'supplier_mode' => $n['supplierMode'],
                'selected' => $this->adminCandidate($selected),
                'candidates' => array_values(array_map(fn(array $c): array => $this->adminCandidate($c), (array)($calculation['candidates'] ?? []))),
                'unavailable' => array_values(array_map(static fn(array $r): array => [
                    'supplier' => isset($r['supplier']['name']) ? (string)$r['supplier']['name'] : null,
                    'reason' => (string)($r['reason'] ?? ''),
                ], array_filter((array)($calculation['unavailable'] ?? []), 'is_array'))),
            ];
        }
        return $result;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input, bool $isAdmin): array
    {
        $meta = $this->meta($isAdmin);
        $limits = $meta['limits'];
        $material = (string)($input['material_id'] ?? ($input['materialTypeId'] ?? ''));
        $quality = (string)($input['quality_id'] ?? ($input['qualityId'] ?? ''));
        if ($material === '' || $this->core->material($this->moduleId, $material) === null) throw new RuntimeException('Не выбран материал.');
        $validQualities = array_column($this->core->availableQualities($this->moduleId, $material), 'id');
        if ($quality === '' || !in_array($quality, $validQualities, true)) throw new RuntimeException('Не выбрано доступное качество печати.');
        $width = (float)($input['width_mm'] ?? ($input['widthMm'] ?? 0));
        $height = (float)($input['height_mm'] ?? ($input['heightMm'] ?? 0));
        $qty = (int)($input['quantity'] ?? 0);
        if ($width < $limits['min_width_mm'] || $width > $limits['max_width_mm']) throw new RuntimeException('Неверная ширина изделия.');
        if ($height < $limits['min_height_mm'] || $height > $limits['max_height_mm']) throw new RuntimeException('Неверная высота изделия.');
        if ($qty < 1 || $qty > $limits['max_quantity']) throw new RuntimeException('Неверное количество.');

        $servicesIn = is_array($input['services'] ?? null) ? $input['services'] : [];
        $validOps = array_column($this->core->operations($this->moduleId), 'id');
        $sides = array_values(array_filter((array)($servicesIn['prokleyka_sides'] ?? []), static fn($v): bool => in_array($v, ['top','right','bottom','left'], true)));
        $luvers = !empty($servicesIn['luvers']);
        $defaultStep = (float)($this->core->moduleConfig($this->moduleId)['defaults']['luvers_step_mm'] ?? 300);
        $luversStep = max(50.0, (float)($servicesIn['luvers_step'] ?? $defaultStep));
        $luversManual = max(0, (int)($servicesIn['luvers_manual'] ?? 0));

        $supplierMode = $isAdmin ? (string)($input['supplier_mode'] ?? ($input['supplierMode'] ?? 'auto_cheapest')) : 'auto_cheapest';
        $allowedModes = ['auto_cheapest', 'auto_fastest', 'compare', 'manual'];
        if (!in_array($supplierMode, $allowedModes, true)) $supplierMode = 'auto_cheapest';
        $supplierId = $isAdmin && $supplierMode === 'manual' ? (string)($input['supplier_id'] ?? ($input['supplierId'] ?? '')) : '';
        if ($supplierMode === 'manual' && $this->core->supplier($supplierId) === null) throw new RuntimeException('Не выбран поставщик.');
        $customMarkup = $isAdmin ? $this->core->normalizeCustomMarkupPercent($input['main_markup_percentage'] ?? null) : null;

        return [
            'supplierMode' => $supplierMode,
            'supplierId' => $supplierId,
            'materialTypeId' => $material,
            'qualityId' => $quality,
            'widthMm' => $width,
            'heightMm' => $height,
            'quantity' => $qty,
            'customMarkupPercent' => $customMarkup,
            'extraServices' => ExtraServices::normalizeSelection($input['logistics'] ?? [], $this->config, 'banner'),
            'extraModule' => 'banner',
            'services' => [
                'rezka_pryamaya' => in_array('rezka_pryamaya', $validOps, true) && !empty($servicesIn['rezka_pryamaya']),
                'prokleyka_sides' => in_array('prokleyka', $validOps, true) ? $sides : [],
                'luvers' => in_array('luvers', $validOps, true) && $luvers,
                'luvers_step' => $luversStep,
                'luvers_manual' => $luversManual,
                'skleyka_image' => in_array('skleyka_image', $validOps, true) && !empty($servicesIn['skleyka_image']),
            ],
        ];
    }

    /** @param array<string,mixed> $item @return array<string,mixed> */
    private function publicPostItem(array $item): array
    {
        $row = ['id' => (string)($item['id'] ?? ''), 'label' => (string)($item['group_label'] ?? ($item['label'] ?? ''))];
        foreach (['meters','count','per_item_count','details','panel_count','seam_count'] as $key) {
            if (array_key_exists($key, $item)) $row[$key] = $item[$key];
        }
        return $row;
    }

    /** @param array<string,mixed> $candidate @return array<string,mixed> */
    private function adminCandidate(array $candidate): array
    {
        $costs = (array)($candidate['costs'] ?? []);
        return [
            'supplier' => (array)($candidate['supplier'] ?? []),
            'material' => (array)($candidate['material'] ?? []),
            'offer' => (array)($candidate['offer'] ?? []),
            'quality' => (array)($candidate['quality'] ?? []),
            'dimensions' => (array)($candidate['dimensions'] ?? []),
            'layout' => (array)($candidate['layout'] ?? []),
            'areas' => (array)($candidate['areas'] ?? []),
            'postprocessing' => (array)($candidate['postprocessing'] ?? []),
            'extra_services' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'cost' => $this->money((float)$x['cost']), 'description' => (string)$x['description']], (array)($candidate['extra_services'] ?? [])),
            'costs' => array_map(fn($v) => is_numeric($v) ? $this->money((float)$v) : $v, $costs),
        ];
    }

    private function money(float $value): float { return round($value, 2); }
}
