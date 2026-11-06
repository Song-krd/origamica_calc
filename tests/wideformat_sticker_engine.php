<?php
declare(strict_types=1);

use CalcV2\Calculation\Wideformat\StickerCalculator;
use CalcV2\Calculation\Wideformat\WideformatCore;

require_once dirname(__DIR__) . '/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/StickerCalculator.php';

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/wideformat.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('film', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$stickers = new StickerCalculator($config);

function stickerAssertNear(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.0001) throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
}

$area = $stickers->calculate([
    'material_id' => 'sticker_white', 'quality_id' => 'eco', 'calculation_mode' => 'area',
    'print_area_m2' => 1, 'sticker_width_mm' => 50, 'sticker_height_mm' => 50,
], true);
stickerAssertNear((float)$area['selection']['area_m2'], 1.0, 'площадь');
if ((int)$area['selection']['count'] !== 361) throw new RuntimeException('Раскладка 50×50 на 1 м² должна дать 361 стикер.');
stickerAssertNear((float)$area['admin']['costs']['supplier_cost'], 950, 'себестоимость 1 м² white eco');
stickerAssertNear((float)$area['selling_price'], 1850, 'цена 1 м² white eco');

$quantity = $stickers->calculate([
    'material_id' => 'sticker_white', 'quality_id' => 'eco', 'calculation_mode' => 'quantity',
    'required_quantity' => 100, 'sticker_width_mm' => 50, 'sticker_height_mm' => 50,
], true);
stickerAssertNear((float)$quantity['selection']['area_m2'], 0.5, 'минимальная площадь по количеству');
if ((int)$quantity['selection']['count'] !== 171) throw new RuntimeException('Раскладка 100 шт. 50×50 должна на оплаченных 0,5 м² дать 171 стикер.');
stickerAssertNear((float)$quantity['admin']['costs']['supplier_cost'], 475, 'себестоимость минимального заказа');
stickerAssertNear((float)$quantity['selling_price'], 950, 'цена минимального заказа');

$small = $stickers->calculate([
    'material_id' => 'sticker_white', 'quality_id' => 'eco', 'calculation_mode' => 'area',
    'print_area_m2' => 1, 'sticker_width_mm' => 15, 'sticker_height_mm' => 30,
], true);
$extraIds = array_column($small['admin']['extras'], 'id');
if (!in_array('sticker_small_surcharge', $extraIds, true)) throw new RuntimeException('Не добавлена доплата за мелкий стикер.');
stickerAssertNear((float)$small['admin']['costs']['supplier_cost'], 1150, 'мелкий стикер себестоимость');
stickerAssertNear((float)$small['selling_price'], 2200, 'мелкий стикер цена');

$lam = $stickers->calculate([
    'material_id' => 'sticker_white', 'quality_id' => 'eco', 'calculation_mode' => 'area',
    'print_area_m2' => 1, 'sticker_width_mm' => 50, 'sticker_height_mm' => 50,
    'extra_lamination' => true,
], true);
stickerAssertNear((float)$lam['admin']['costs']['supplier_cost'], 1550, 'ламинация себестоимость');
stickerAssertNear((float)$lam['selling_price'], 2950, 'ламинация цена');

$manager = $stickers->calculate([
    'material_id' => 'sticker_clear', 'quality_id' => 'uv_cmyk_white', 'calculation_mode' => 'area',
    'print_area_m2' => 1, 'sticker_width_mm' => 50, 'sticker_height_mm' => 50, 'lak_folga' => true,
], false);
$managerJson = json_encode($manager, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['supplier_cost', 'print_cost', 'markup_amount', 'price_m2', 'supplier', 'offer'] as $forbidden) {
    if (str_contains($managerJson, $forbidden)) throw new RuntimeException('Менеджерский ответ содержит внутреннее поле: ' . $forbidden);
}
if ((float)$manager['selling_price'] <= 0) throw new RuntimeException('Менеджерская цена не рассчитана.');

$meta = $stickers->meta(false);
$metaJson = json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['supplier', 'markup_slider', 'extra_lamination_price_m2', 'small_sticker_surcharge_m2', 'lak_folga_price_m2'] as $forbidden) {
    if (str_contains($metaJson, $forbidden)) throw new RuntimeException('Менеджерская meta содержит внутреннее поле: ' . $forbidden);
}

echo "wideformat_sticker_engine: OK\n";
