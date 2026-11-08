<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

use CalcV2\Calculation\ExtraServices;
use CalcV2\Calculation\ModuleCalculator;
use RuntimeException;

/**
 * Общий каркас рулонной печати (плёнка, баннеры, «Прочее»): форма по прайсу wideformat,
 * проверка параметров, выбор поставщика в WideformatCore и разделение ответа: менеджер
 * получает цену и выбранные параметры, администратор — ещё поставщиков и себестоимость.
 * Наследник задаёт константы модуля и свои услуги постобработки.
 */
abstract class RollPrintCalculator implements ModuleCalculator
{
    /** id модуля калькулятора: film, banner, other */
    protected const MODULE = '';
    /** id модуля в прайсе wideformat: plenka, banner, other */
    protected const ENGINE_MODULE = '';
    /** Название в результате расчёта и запасное название формы */
    protected const TITLE = '';
    /** Показывать ли ламинацию у материалов в мета-данных */
    protected const WITH_LAMINATIONS = false;
    /** Режимы выбора поставщика, доступные администратору и менеджеру */
    protected const SUPPLIER_MODES_ADMIN = ['auto_cheapest', 'auto_fastest', 'compare', 'manual'];
    protected const SUPPLIER_MODES_MANAGER = ['auto_cheapest'];

    /** @var array<string,mixed> */
    protected array $config;
    protected WideformatCore $core;

    /** @param array<string,mixed> $config прайс wideformat с «Настройками системы» */
    final public function __construct(array $config)
    {
        $this->config = $config;
        $this->core = new WideformatCore($config);
    }

    /**
     * Услуги постобработки модуля из формы (поле services) в виде, понятном WideformatCore.
     *
     * @param array<string,mixed> $services
     * @return array<string,mixed>
     */
    abstract protected function normalizeServices(array $services, string $material, string $quality): array;

    /**
     * Строка постобработки для менеджера: без цен и площадей поставщика.
     *
     * @param array<string,mixed> $item
     * @return array<string,mixed>
     */
    abstract protected function publicPostItem(array $item): array;

    /** @param array<string,mixed> $module @return array<string,mixed> дополнительные значения по умолчанию */
    protected function extraDefaults(array $module): array
    {
        return [];
    }

    /** @param array<string,mixed> $module @return array<string,mixed> дополнительные поля мета-данных */
    protected function extraMeta(array $module): array
    {
        return [];
    }

    /** @return array<string,mixed> */
    public function meta(bool $isAdmin = false): array
    {
        $module = $this->core->moduleConfig(static::ENGINE_MODULE);
        $calc = $this->core->calculationConfig();
        $materials = [];
        foreach ($this->core->availableMaterialTypes(static::ENGINE_MODULE) as $material) {
            $id = $material['id'];
            $row = [
                'id' => $id,
                'label' => $material['label'],
                'group' => $material['group'],
                'qualities' => $this->core->availableQualities(static::ENGINE_MODULE, $id),
            ];
            if (static::WITH_LAMINATIONS) {
                $row['laminations'] = $this->core->laminationTypes(static::ENGINE_MODULE, $id);
            }
            if ($isAdmin) {
                $row['by_supplier'] = $this->materialBySupplier($id);
            }
            $materials[] = $row;
        }

        $operations = [];
        foreach ($this->core->operations(static::ENGINE_MODULE) as $op) {
            $operations[] = [
                'id' => (string)$op['id'],
                'label' => (string)($op['name'] ?? $op['id']),
                'input_type' => (string)($op['input_type'] ?? 'checkbox'),
            ];
        }

        $meta = [
            'module' => static::MODULE,
            'engine_module' => static::ENGINE_MODULE,
            'title' => (string)($module['name'] ?? static::TITLE),
            'materials' => $materials,
            'operations' => $operations,
            'defaults' => [
                'width_mm' => (float)($calc['default_width_mm'] ?? 1000),
                'height_mm' => (float)($calc['default_height_mm'] ?? 1000),
                'quantity' => (int)($module['defaults']['quantity'] ?? ($calc['default_quantity'] ?? 1)),
            ] + $this->extraDefaults($module),
            'limits' => $this->limits(),
            'rounding_step' => (float)($calc['selling_round_step'] ?? ($calc['round_step'] ?? 50)),
            'logistics' => ExtraServices::meta($this->config, static::MODULE),
        ] + $this->extraMeta($module);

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
        $calculation = $this->core->calculate(static::ENGINE_MODULE, $n);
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
            'module' => static::MODULE,
            'title' => static::TITLE,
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

    /** @return array{min_width_mm:float,min_height_mm:float,max_width_mm:float,max_height_mm:float,max_quantity:int} */
    private function limits(): array
    {
        $calc = $this->core->calculationConfig();
        return [
            'min_width_mm' => (float)($calc['min_width_mm'] ?? 1),
            'min_height_mm' => (float)($calc['min_height_mm'] ?? 1),
            'max_width_mm' => (float)($calc['max_width_mm'] ?? 100000),
            'max_height_mm' => (float)($calc['max_height_mm'] ?? 100000),
            'max_quantity' => (int)($calc['max_quantity'] ?? 10000),
        ];
    }

    /** @return array<string,array<string,mixed>> поставщик → качества (и ламинации) материала у него */
    private function materialBySupplier(string $materialId): array
    {
        $bySupplier = [];
        foreach ($this->core->suppliers() as $supplier) {
            $sid = (string)$supplier['id'];
            $materials = $this->core->availableMaterialTypes(static::ENGINE_MODULE, $sid);
            if (!array_filter($materials, static fn(array $m): bool => $m['id'] === $materialId)) continue;
            $row = ['qualities' => $this->core->availableQualities(static::ENGINE_MODULE, $materialId, $sid)];
            if (static::WITH_LAMINATIONS) {
                $row['laminations'] = $this->core->laminationTypes(static::ENGINE_MODULE, $materialId, $sid);
            }
            $bySupplier[$sid] = $row;
        }
        return $bySupplier;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input, bool $isAdmin): array
    {
        $limits = $this->limits();
        $material = (string)($input['material_id'] ?? ($input['materialTypeId'] ?? ''));
        $quality = (string)($input['quality_id'] ?? ($input['qualityId'] ?? ''));
        if ($material === '' || $this->core->material(static::ENGINE_MODULE, $material) === null) throw new RuntimeException('Не выбран материал.');
        $validQualities = array_column($this->core->availableQualities(static::ENGINE_MODULE, $material), 'id');
        if ($quality === '' || !in_array($quality, $validQualities, true)) throw new RuntimeException('Не выбрано доступное качество печати.');
        $width = (float)($input['width_mm'] ?? ($input['widthMm'] ?? 0));
        $height = (float)($input['height_mm'] ?? ($input['heightMm'] ?? 0));
        $qty = (int)($input['quantity'] ?? 0);
        if ($width < $limits['min_width_mm'] || $width > $limits['max_width_mm']) throw new RuntimeException('Неверная ширина изделия.');
        if ($height < $limits['min_height_mm'] || $height > $limits['max_height_mm']) throw new RuntimeException('Неверная высота изделия.');
        if ($qty < 1 || $qty > $limits['max_quantity']) throw new RuntimeException('Неверное количество.');

        $services = $this->normalizeServices(is_array($input['services'] ?? null) ? $input['services'] : [], $material, $quality);

        // Конкретного поставщика и режимы сравнения выбирает только администратор.
        $supplierMode = (string)($input['supplier_mode'] ?? ($input['supplierMode'] ?? 'auto_cheapest'));
        if (!in_array($supplierMode, $isAdmin ? static::SUPPLIER_MODES_ADMIN : static::SUPPLIER_MODES_MANAGER, true)) $supplierMode = 'auto_cheapest';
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
            'extraServices' => ExtraServices::normalizeSelection($input['logistics'] ?? [], $this->config, static::MODULE),
            'extraModule' => static::MODULE,
            'services' => $services,
        ];
    }

    /** @return list<string> id операций постобработки, доступных модулю в прайсе */
    protected function operationIds(): array
    {
        return array_column($this->core->operations(static::ENGINE_MODULE), 'id');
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

    private function money(float $value): float
    {
        return round($value, 2);
    }
}
