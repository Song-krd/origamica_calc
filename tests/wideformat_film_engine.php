<?php
declare(strict_types=1);

use CalcV2\Calculation\Wideformat\FilmCalculator;
use CalcV2\Calculation\Wideformat\WideformatCore;

require_once dirname(__DIR__) . '/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/FilmCalculator.php';

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/wideformat.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('film', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$core = new WideformatCore($config);

$cases = [
    [
        'name' => 'Белая 1×1 м интерьерная',
        'params' => [
            'materialTypeId' => 'plenka_white', 'qualityId' => 'interior',
            'widthMm' => 1000, 'heightMm' => 1000, 'quantity' => 1,
            'supplierMode' => 'auto_cheapest', 'services' => [],
        ],
        'supplier' => 'print_m2', 'roll' => 1050, 'cost' => 610, 'price' => 1200,
    ],
    [
        'name' => 'Белая + резка',
        'params' => [
            'materialTypeId' => 'plenka_white', 'qualityId' => 'interior',
            'widthMm' => 700, 'heightMm' => 1500, 'quantity' => 3,
            'supplierMode' => 'auto_cheapest', 'services' => ['rezka_pryamaya' => true],
        ],
        'supplier' => 'print_m2', 'roll' => 1600, 'cost' => 2060, 'price' => 3850,
    ],
    [
        'name' => 'Китай + ламинация',
        'params' => [
            'materialTypeId' => 'plenka_white_china', 'qualityId' => 'wideformat',
            'widthMm' => 900, 'heightMm' => 2400, 'quantity' => 2,
            'supplierMode' => 'auto_cheapest', 'services' => ['laminaciya_id' => 'mat_gloss'],
        ],
        'supplier' => 'print_m2', 'roll' => 1070, 'cost' => 3325, 'price' => 6100,
    ],
    [
        'name' => 'Белая УФ + лак/фольга',
        'params' => [
            'materialTypeId' => 'plenka_white', 'qualityId' => 'uv',
            'widthMm' => 900, 'heightMm' => 1200, 'quantity' => 2,
            'supplierMode' => 'auto_cheapest', 'services' => ['lak_folga' => true],
        ],
        'supplier' => 'print_dias', 'roll' => 1270, 'cost' => 4020, 'price' => 7250,
    ],
];

function assertNear(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.0001) {
        throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
    }
}

foreach ($cases as $case) {
    $result = $core->calculate('plenka', $case['params']);
    $selected = $result['selected'] ?? null;
    if (!is_array($selected)) throw new RuntimeException($case['name'] . ': вариант не выбран');
    if (($selected['supplier']['id'] ?? '') !== $case['supplier']) throw new RuntimeException($case['name'] . ': другой поставщик');
    assertNear((float)$selected['layout']['roll_width_mm'], (float)$case['roll'], $case['name'] . ' рулон');
    assertNear((float)$selected['costs']['supplier_cost'], (float)$case['cost'], $case['name'] . ' себестоимость');
    assertNear((float)$selected['costs']['manager_price'], (float)$case['price'], $case['name'] . ' цена');
}

$film = new FilmCalculator($config);
$manager = $film->calculate([
    'material_id' => 'plenka_white', 'quality_id' => 'interior',
    'width_mm' => 1000, 'height_mm' => 1000, 'quantity' => 1,
    'services' => [],
], false);
$managerJson = json_encode($manager, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['supplier_cost', 'print_cost', 'waste_cost', 'markup_amount', 'print_m2', 'print_m2'] as $forbidden) {
    if (str_contains($managerJson, $forbidden)) throw new RuntimeException('Менеджерский ответ содержит внутреннее поле: ' . $forbidden);
}
if (str_contains($managerJson, 'print_m2') || str_contains($managerJson, 'print_m2')) throw new RuntimeException('Менеджерский ответ содержит внутренние данные.');
if ((float)$manager['selling_price'] !== 1200.0) throw new RuntimeException('Менеджерская цена не соответствует прогрессивной шкале.');

echo "wideformat_film_engine: OK\n";
