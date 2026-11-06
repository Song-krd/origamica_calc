<?php
declare(strict_types=1);

use CalcV2\Calculation\Wideformat\OtherCalculator;
use CalcV2\Calculation\Wideformat\WideformatCore;

require_once dirname(__DIR__) . '/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/OtherCalculator.php';

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/wideformat.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('film', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$core = new WideformatCore($config);

$cases = [
    [
        'name' => 'Постерная бумага 1×1 м',
        'params' => [
            'materialTypeId' => 'other_poster_paper', 'qualityId' => 'interior',
            'widthMm' => 1000, 'heightMm' => 1000, 'quantity' => 1,
            'supplierMode' => 'auto_cheapest', 'services' => [],
        ],
        'supplier' => 'print_m2', 'roll' => 1270, 'cost' => 505, 'price' => 1000,
    ],
    [
        'name' => 'Натуральный холст + резка',
        'params' => [
            'materialTypeId' => 'other_canvas_natural', 'qualityId' => 'interior',
            'widthMm' => 700, 'heightMm' => 1500, 'quantity' => 2,
            'supplierMode' => 'auto_cheapest', 'services' => ['rezka_pryamaya' => true],
        ],
        'supplier' => 'print_m2', 'roll' => 910, 'cost' => 2930, 'price' => 5400,
    ],
    [
        'name' => 'Бэклит 1,2×2,4 м',
        'params' => [
            'materialTypeId' => 'other_backlit', 'qualityId' => 'interior',
            'widthMm' => 1200, 'heightMm' => 2400, 'quantity' => 1,
            'supplierMode' => 'auto_cheapest', 'services' => [],
        ],
        'supplier' => 'print_m2', 'roll' => 1270, 'cost' => 2215, 'price' => 4150,
    ],
];

function otherAssertNear(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.0001) throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
}

foreach ($cases as $case) {
    $result = $core->calculate('other', $case['params']);
    $selected = $result['selected'] ?? null;
    if (!is_array($selected)) throw new RuntimeException($case['name'] . ': вариант не выбран');
    if (($selected['supplier']['id'] ?? '') !== $case['supplier']) throw new RuntimeException($case['name'] . ': другой поставщик');
    otherAssertNear((float)$selected['layout']['roll_width_mm'], (float)$case['roll'], $case['name'] . ' рулон');
    otherAssertNear((float)$selected['costs']['supplier_cost'], (float)$case['cost'], $case['name'] . ' себестоимость');
    otherAssertNear((float)$selected['costs']['manager_price'], (float)$case['price'], $case['name'] . ' цена');
}

$other = new OtherCalculator($config);
$manager = $other->calculate([
    'material_id' => 'other_poster_paper', 'quality_id' => 'interior',
    'width_mm' => 1000, 'height_mm' => 1000, 'quantity' => 1,
    'services' => ['rezka_pryamaya' => true],
], false);
$managerJson = json_encode($manager, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['supplier_cost', 'print_cost', 'waste_cost', 'markup_amount', 'price_m2', 'price_per_meter', 'supplier_mode', 'candidates'] as $forbidden) {
    if (str_contains($managerJson, $forbidden)) throw new RuntimeException('Менеджерский ответ содержит внутреннее поле: ' . $forbidden);
}
if ((float)$manager['selling_price'] <= 0) throw new RuntimeException('Менеджерская цена не рассчитана.');

$meta = $other->meta(false);
$metaJson = json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['suppliers', 'supplier_modes', 'by_supplier', 'markup_slider'] as $forbidden) {
    if (str_contains($metaJson, $forbidden)) throw new RuntimeException('Менеджерская meta содержит внутреннее поле: ' . $forbidden);
}

echo "wideformat_other_engine: OK\n";
