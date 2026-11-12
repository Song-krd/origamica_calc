<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Laser;

use CalcV2\Calculation\ExtraServices;
use CalcV2\Calculation\ModuleCalculator;
use RuntimeException;

/**
 * Лазерная гравировка табличек, бейджей и шильдов (собственное производство).
 *
 * Цена строится не как наценка на закупку, а по времени работы у станка:
 *   время(мин) = площадь × заполнение × время 1 см²(режим)
 *              × (рамка ? 1 + наценка рамки% : 1)
 *              + накладное на задание + периметр / скорость реза + руки
 * Изделие вырезается всегда, поэтому рез контура входит в каждый расчёт.
 * Рамка по периметру увеличивает только время растра на процент из прайса
 * (frame.engrave_markup_percent, по умолчанию 45 %); база, руки, накладное время,
 * рез и материал от рамки не меняются.
 *   цена/шт    = материал + база + время(ч) × ставка ₽/час,  не ниже минималки заказа
 * Себестоимость из кармана = материал + машинное время × станко-час; налог
 * вычитается из выручки. Данные себестоимости и ставок доступны только администратору.
 */
final class LaserCalculator implements ModuleCalculator
{
    /** @var array<string,mixed> */
    private array $config;

    /** @param array<string,mixed> $config */
    public function __construct(array $config)
    {
        $this->config = $config;
    }

    /** @return array<string,mixed> */
    private function calc(): array
    {
        return is_array($this->config['calculation'] ?? null) ? $this->config['calculation'] : [];
    }

    /** @return array<int,array<string,mixed>> */
    private function materials(): array
    {
        return array_values(array_filter((array)($this->config['materials'] ?? []), 'is_array'));
    }

    /** @return array<int,array<string,mixed>> */
    private function fillLevels(): array
    {
        return array_values(array_filter((array)($this->config['fill_levels'] ?? []), 'is_array'));
    }

    /** @return array<int,array<string,mixed>> */
    private function regimes(): array
    {
        return array_values(array_filter((array)($this->config['regimes'] ?? []), 'is_array'));
    }

    /** @param array<int,array<string,mixed>> $rows */
    private function find(array $rows, string $id): ?array
    {
        foreach ($rows as $row) {
            if ((string)($row['id'] ?? '') === $id && $id !== '') return $row;
        }
        return null;
    }

    /** @return array<string,mixed> */
    public function meta(bool $isAdmin = false): array
    {
        $calc = $this->calc();
        $materials = array_map(static fn(array $m): array => [
            'id' => (string)($m['id'] ?? ''),
            'label' => (string)($m['label'] ?? ($m['id'] ?? '')),
            'group' => (string)($m['group'] ?? 'Материал'),
        ], $this->materials());
        $fill = array_map(static fn(array $f): array => [
            'id' => (string)($f['id'] ?? ''),
            'label' => (string)($f['label'] ?? ($f['id'] ?? '')),
        ], $this->fillLevels());
        $regimes = array_map(static fn(array $r): array => [
            'id' => (string)($r['id'] ?? ''),
            'label' => (string)($r['label'] ?? ($r['id'] ?? '')),
        ], $this->regimes());

        return [
            'module' => 'laser',
            'title' => 'Лазерная гравировка',
            'materials' => $materials,
            'fill_levels' => $fill,
            'regimes' => $regimes,
            'frame_label' => (string)(($this->config['frame']['label'] ?? null) ?? 'Рамка по периметру (гравировка)'),
            'defaults' => [
                'width_mm' => (float)($calc['default_width_mm'] ?? 70),
                'height_mm' => (float)($calc['default_height_mm'] ?? 30),
                'quantity' => (int)($calc['default_quantity'] ?? 1),
            ],
            'limits' => [
                'min_width_mm' => (float)($calc['min_width_mm'] ?? 1),
                'min_height_mm' => (float)($calc['min_height_mm'] ?? 1),
                'max_width_mm' => (float)($calc['max_width_mm'] ?? 2000),
                'max_height_mm' => (float)($calc['max_height_mm'] ?? 2000),
                'max_quantity' => (int)($calc['max_quantity'] ?? 100000),
            ],
            'rounding_step' => (float)($calc['selling_round_step'] ?? 50),
            'logistics' => ExtraServices::meta($this->config, 'laser'),
        ];
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $n = $this->normalize($input);
        $calc = $this->calc();
        $material = $n['material'];
        $regime = $n['regime'];
        $fill = $n['fill'];

        $areaCm2 = ($n['widthMm'] / 10.0) * ($n['heightMm'] / 10.0);
        $perimeterCm = 2.0 * ($n['widthMm'] + $n['heightMm']) / 10.0;

        // Материал: цена листа → ₽/см², с учётом отхода.
        $sheetArea = max(0.0, (float)($material['sheet_width_mm'] ?? 0) / 10.0 * (float)($material['sheet_height_mm'] ?? 0) / 10.0);
        $pricePerCm2 = $sheetArea > 0 ? (float)($material['sheet_price'] ?? 0) / $sheetArea : 0.0;
        $wasteFactor = max(0.0, min(0.95, (float)($calc['waste_percent'] ?? 0) / 100));
        $materialPerPiece = $areaCm2 * $pricePerCm2 / (1 - $wasteFactor);

        // Машинное время: растр гравируемой зоны + накладное + рез контура (всегда).
        // Рамка по периметру — наценка на время растра (не на материал и не на рез).
        $minutesPerCm2 = $this->minutesPerCm2($regime);
        $coverage = max(0.0, min(1.0, (float)($fill['coverage'] ?? 0)));
        $engraveArea = $areaCm2 * $coverage;
        $frameMarkup = $n['frame'] ? $this->frameMarkupPercent() : 0.0;
        $engraveMinutes = $engraveArea * $minutesPerCm2 * (1 + $frameMarkup / 100);
        $overhead = max(0.0, (float)($calc['job_overhead_minutes'] ?? 0));
        $cutSpeed = max(0.001, (float)($calc['cut_speed_cm_min'] ?? 0));
        $cutMinutes = $perimeterCm / $cutSpeed;
        $machineMinutes = $engraveMinutes + $overhead + $cutMinutes;
        $handling = max(0.0, (float)($calc['handling_minutes'] ?? 0));
        $fullMinutes = $machineMinutes + $handling;

        $hourlyRate = max(0.0, (float)($calc['hourly_rate'] ?? 0));
        $baseFee = max(0.0, (float)($calc['base_fee'] ?? 0));
        $machineHourCost = max(0.0, (float)($calc['machine_hour_cost'] ?? 0));

        $timePricePerPiece = $materialPerPiece + $baseFee + $fullMinutes / 60.0 * $hourlyRate;
        $costPerPiece = $materialPerPiece + $machineMinutes / 60.0 * $machineHourCost;

        $qty = $n['quantity'];
        $minOrder = max(0.0, (float)($calc['min_order'] ?? 0));
        $rawSelling = max($minOrder, $timePricePerPiece * $qty);
        $sellingStep = max(0.0, (float)($calc['selling_round_step'] ?? 0));
        $selling = $this->roundUp($rawSelling, $sellingStep);
        $rounding = $selling - $rawSelling;
        // Доп. услуги из «Настроек системы»: после округления, по себестоимости, вне цены за штуку.
        [$serviceItems, $serviceCost] = ExtraServices::items($n['logistics'], $this->config, 'laser', $qty);
        $unitPrice = $qty > 0 ? $selling / $qty : 0.0;
        $selling += $serviceCost;
        $totalCost = $costPerPiece * $qty + $serviceCost;
        $taxRate = max(0.0, (float)($this->config['TAX_RATE'] ?? 0));
        $tax = $selling * $taxRate;
        $labourProfit = $selling - $tax - $totalCost;

        $result = [
            'module' => 'laser',
            'title' => 'Лазерная гравировка',
            'selection' => [
                'material_id' => (string)($material['id'] ?? ''),
                'material' => (string)($material['label'] ?? ''),
                'regime_id' => (string)($regime['id'] ?? ''),
                'regime' => (string)($regime['label'] ?? ''),
                'fill_id' => (string)($fill['id'] ?? ''),
                'fill' => (string)($fill['label'] ?? ''),
                'width_mm' => $n['widthMm'],
                'height_mm' => $n['heightMm'],
                'quantity' => $qty,
                'frame' => $n['frame'],
                'logistics' => $n['logistics'],
            ],
            'selling_price' => $this->money($selling),
            'price_per_piece' => $this->money($unitPrice),
            'logistics_included' => $n['logistics'] !== [],
            'logistics_details' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'client_price' => $this->money((float)$x['cost'])], $serviceItems),
        ];

        if ($isAdmin) {
            $result['admin'] = [
                'dimensions' => [
                    'area_cm2' => $this->round2($areaCm2),
                    'engrave_area_cm2' => $this->round2($engraveArea),
                    'perimeter_cm' => $this->round2($perimeterCm),
                    'engrave_minutes' => $this->round2($engraveMinutes),
                    'frame_markup_percent' => $this->percent($frameMarkup),
                    'overhead_minutes' => $this->round2($overhead),
                    'cut_minutes' => $this->round2($cutMinutes),
                    'machine_minutes' => $this->round2($machineMinutes),
                    'full_minutes' => $this->round2($fullMinutes),
                ],
                'per_piece' => [
                    'material' => $this->money($materialPerPiece),
                    'machine_cost' => $this->money($machineMinutes / 60.0 * $machineHourCost),
                    'time_price' => $this->money($timePricePerPiece),
                    'cost' => $this->money($costPerPiece),
                ],
                'cost' => [
                    'material' => $this->money($materialPerPiece * $qty),
                    'machine' => $this->money($machineMinutes / 60.0 * $machineHourCost * $qty),
                    'logistics' => $this->money($serviceCost),
                    'total' => $this->money($totalCost),
                ],
                'pricing' => [
                    'material' => $this->money($materialPerPiece * $qty),
                    'base_fee' => $this->money($baseFee * $qty),
                    'time_amount' => $this->money($fullMinutes / 60.0 * $hourlyRate * $qty),
                    'hourly_rate' => $this->money($hourlyRate),
                    'min_order_applied' => $rawSelling <= $minOrder && $timePricePerPiece * $qty < $minOrder,
                    'raw_selling_price' => $this->money($rawSelling),
                    'rounding' => $this->money($rounding),
                    'logistics' => $this->money($serviceCost),
                    'selling_price' => $this->money($selling),
                    'tax_rate_percentage' => $this->percent($taxRate * 100),
                    'tax' => $this->money($tax),
                    'labour_profit' => $this->money($labourProfit),
                    'margin_percentage' => $selling > 0 ? $this->percent(($labourProfit / $selling) * 100) : 0.0,
                ],
                'logistics' => array_map(fn(array $x): array => ['name' => (string)$x['name'], 'cost' => $this->money((float)$x['cost']), 'description' => (string)$x['description']], $serviceItems),
            ];
        }

        return $result;
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalize(array $input): array
    {
        $calc = $this->calc();
        $materialId = (string)($input['material_id'] ?? '');
        $material = $this->find($this->materials(), $materialId);
        if ($material === null) throw new RuntimeException('Не выбран материал.');

        $regimeId = (string)($input['regime_id'] ?? '');
        $regime = $this->find($this->regimes(), $regimeId);
        if ($regime === null) throw new RuntimeException('Не выбран режим гравировки.');

        $fillId = (string)($input['fill_id'] ?? '');
        $fill = $this->find($this->fillLevels(), $fillId);
        if ($fill === null) throw new RuntimeException('Не выбран уровень заполнения.');

        $width = (float)($input['width_mm'] ?? 0);
        $height = (float)($input['height_mm'] ?? 0);
        $qty = (int)($input['quantity'] ?? 0);
        $minW = (float)($calc['min_width_mm'] ?? 1);
        $minH = (float)($calc['min_height_mm'] ?? 1);
        $maxW = (float)($calc['max_width_mm'] ?? 2000);
        $maxH = (float)($calc['max_height_mm'] ?? 2000);
        $maxQty = (int)($calc['max_quantity'] ?? 100000);
        if (!is_finite($width) || $width < $minW || $width > $maxW) throw new RuntimeException('Неверная ширина изделия.');
        if (!is_finite($height) || $height < $minH || $height > $maxH) throw new RuntimeException('Неверная высота изделия.');
        if ($qty < 1 || $qty > $maxQty) throw new RuntimeException('Неверное количество.');

        return [
            'material' => $material,
            'regime' => $regime,
            'fill' => $fill,
            'widthMm' => $width,
            'heightMm' => $height,
            'quantity' => $qty,
            'frame' => !empty($input['frame']),
            'logistics' => ExtraServices::normalizeSelection($input['logistics'] ?? [], $this->config, 'laser'),
        ];
    }

    /**
     * Время гравировки 1 см² режима, мин. Основной ключ — minutes_per_cm2; прайсы,
     * опубликованные раньше, хранят производительность rate_cm2_min (см²/мин) —
     * для них время = 1 / производительность.
     *
     * @param array<string,mixed> $regime
     */
    private function minutesPerCm2(array $regime): float
    {
        $minutes = $regime['minutes_per_cm2'] ?? null;
        if (is_numeric($minutes) && (float)$minutes > 0) return (float)$minutes;
        $rate = $regime['rate_cm2_min'] ?? null;
        if (is_numeric($rate) && (float)$rate > 0) return 1.0 / max(0.001, (float)$rate);
        return 1000.0; // режим без времени: как прежний нижний предел производительности 0,001 см²/мин
    }

    /** Наценка рамки на время растра, %; если в прайсе ключа нет — 45 %. */
    private function frameMarkupPercent(): float
    {
        $frame = is_array($this->config['frame'] ?? null) ? $this->config['frame'] : [];
        $value = $frame['engrave_markup_percent'] ?? 45;
        return is_numeric($value) ? max(0.0, (float)$value) : 45.0;
    }

    private function roundUp(float $value, float $step): float
    {
        if ($step <= 0) return round($value, 2);
        return ceil($value / $step - 1e-9) * $step;
    }

    private function money(float $value): float { return round($value, 2); }
    private function round2(float $value): float { return round($value, 2); }
    private function percent(float $value): float { return round($value, 2); }
}
