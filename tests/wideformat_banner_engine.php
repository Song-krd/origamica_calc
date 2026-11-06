<?php
declare(strict_types=1);

use CalcV2\Calculation\Wideformat\BannerCalculator;
use CalcV2\Calculation\Wideformat\WideformatCore;

require_once dirname(__DIR__) . '/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/BannerCalculator.php';

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/wideformat.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('film', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$core = new WideformatCore($config);

$cases = [
    [
        'name' => 'Баннер 440 интерьерный 1×2 м',
        'params' => [
            'materialTypeId' => 'banner_440', 'qualityId' => 'interior',
            'widthMm' => 1000, 'heightMm' => 2000, 'quantity' => 1,
            'supplierMode' => 'auto_cheapest', 'services' => [],
        ],
        'supplier' => 'print_m2', 'roll' => 2200, 'cost' => 910, 'price' => 1750,
    ],
    [
        'name' => 'Проклейка + люверсы',
        'params' => [
            'materialTypeId' => 'banner_440', 'qualityId' => 'interior',
            'widthMm' => 1000, 'heightMm' => 2000, 'quantity' => 2,
            'supplierMode' => 'auto_cheapest',
            'services' => ['prokleyka_sides' => ['top','bottom'], 'luvers' => true, 'luvers_step' => 300],
        ],
        'supplier' => 'print_m2', 'roll' => 2200, 'cost' => 2635, 'price' => 4900,
    ],
    [
        'name' => 'Панелирование + склейка',
        'params' => [
            'materialTypeId' => 'banner_440', 'qualityId' => 'interior',
            'widthMm' => 4000, 'heightMm' => 3500, 'quantity' => 1,
            'supplierMode' => 'auto_cheapest', 'services' => ['skleyka_image' => true],
        ],
        'supplier' => 'print_m2', 'roll' => 2200, 'cost' => 6800, 'price' => 11750,
        'panel_count' => 2,
    ],
];

function bannerAssertNear(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.0001) throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
}

foreach ($cases as $case) {
    $result = $core->calculate('banner', $case['params']);
    $selected = $result['selected'] ?? null;
    if (!is_array($selected)) throw new RuntimeException($case['name'] . ': вариант не выбран');
    if (($selected['supplier']['id'] ?? '') !== $case['supplier']) throw new RuntimeException($case['name'] . ': другой поставщик');
    bannerAssertNear((float)$selected['layout']['roll_width_mm'], (float)$case['roll'], $case['name'] . ' рулон');
    bannerAssertNear((float)$selected['costs']['supplier_cost'], (float)$case['cost'], $case['name'] . ' себестоимость');
    bannerAssertNear((float)$selected['costs']['manager_price'], (float)$case['price'], $case['name'] . ' цена');
    if (isset($case['panel_count']) && (int)($selected['layout']['panel_count'] ?? 0) !== $case['panel_count']) throw new RuntimeException($case['name'] . ': неверное число полотен');
}

$banner = new BannerCalculator($config);
$manager = $banner->calculate([
    'material_id' => 'banner_440', 'quality_id' => 'interior',
    'width_mm' => 1000, 'height_mm' => 2000, 'quantity' => 1,
    'services' => ['luvers' => true, 'luvers_manual' => 8],
], false);
$managerJson = json_encode($manager, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['supplier_cost', 'print_cost', 'waste_cost', 'markup_amount', 'price_m2', 'price_per_item'] as $forbidden) {
    if (str_contains($managerJson, $forbidden)) throw new RuntimeException('Менеджерский ответ содержит внутреннее поле: ' . $forbidden);
}
if ((float)$manager['selling_price'] <= 0) throw new RuntimeException('Менеджерская цена не рассчитана.');

echo "wideformat_banner_engine: OK\n";
