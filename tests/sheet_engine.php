<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Calculation/Digital/SheetCalculator.php';

use CalcV2\Calculation\Digital\SheetCalculator;

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$calc = new SheetCalculator($config);

function assertSameValue(mixed $actual, mixed $expected, string $message): void {
    if ($actual !== $expected) {
        fwrite(STDERR, "FAIL: {$message}. expected=" . var_export($expected, true) . " actual=" . var_export($actual, true) . PHP_EOL);
        exit(1);
    }
}
function assertNear(float $actual, float $expected, string $message, float $eps = 0.001): void {
    if (abs($actual - $expected) > $eps) {
        fwrite(STDERR, "FAIL: {$message}. expected={$expected} actual={$actual}" . PHP_EOL);
        exit(1);
    }
}

$manager = $calc->calculate([
    'format' => 'A4',
    'quantity' => 100,
    'print_type' => '4+0',
    'paper_type' => 'Мелованная 115г',
    'post_processing' => [],
    'logistics' => [],
], false);
assertSameValue(isset($manager['admin']), false, 'manager must not receive admin costs');
assertSameValue($manager['calculation_quantity'], 100, 'A4 quantity');
assertSameValue($manager['format']['sheets'], 50, 'A4 sheets');
assertNear((float)$manager['selling_price'], 4000.0, 'A4 selling price');
assertNear((float)$manager['price_per_piece'], 40.0, 'A4 unit price');

$admin = $calc->calculate([
    'format' => 'A4',
    'quantity' => 100,
    'print_type' => '4+0',
    'paper_type' => 'Мелованная 115г',
    'post_processing' => [
        ['name' => 'Биговка', 'count' => 1],
    ],
    'logistics' => ['Доставка'],
], true);
assertNear((float)$admin['admin']['cost']['paper'], 350.0, 'paper cost');
assertNear((float)$admin['admin']['cost']['print'], 2000.0, 'print cost');
assertNear((float)$admin['admin']['cost']['additional_services'], 100.0, 'creasing cost');
assertNear((float)$admin['admin']['pricing']['additional_services_markup'], 50.0, 'creasing markup 50%');
assertNear((float)$admin['admin']['cost']['logistics'], 500.0, 'delivery cost');
assertNear((float)$admin['selling_price'], 4650.0, 'selling incl delivery');
assertNear((float)$admin['price_per_piece'], 41.5, 'unit price excludes delivery');

$rounded = $calc->calculate([
    'format' => 'A5',
    'quantity' => 10,
    'print_type' => '4+0',
    'paper_type' => 'Мелованная 115г',
    'post_processing' => [],
    'logistics' => [],
], true);
assertSameValue($rounded['requested_quantity'], 10, 'requested qty preserved');
assertSameValue($rounded['calculation_quantity'], 12, 'A5 quantity rounded to production minimum');
assertSameValue($rounded['format']['sheets'], 3, 'A5 sheets after rounding');

$custom = $calc->calculate([
    'format' => 'Кастомный',
    'width' => 90,
    'height' => 50,
    'quantity' => 25,
    'print_type' => '4+0',
    'paper_type' => 'Мелованная 300г',
    'post_processing' => [],
    'logistics' => [],
], true);
assertSameValue($custom['format']['pieces_per_sheet'], 24, 'custom layout pieces');
assertSameValue($custom['calculation_quantity'], 48, 'custom quantity rounded to sheet multiple');
assertSameValue($custom['format']['sheets'], 2, 'custom sheets');

$bw = $calc->calculate([
    'format' => 'A3',
    'quantity' => 5,
    'print_type' => '1+1',
    'paper_type' => 'Офсетная 80г',
    'post_processing' => [],
    'logistics' => [],
], true);
assertNear((float)$bw['admin']['print']['price_per_sheet'], 48.0, '1+1 uses 4+4 base × 0.8');

$meta = $calc->meta();
assertSameValue(
    array_map(static fn(array $row): string => (string)$row['id'], $meta['formats']),
    ['A3','A4','A5','A6','A7','Визитка','Евро','Кастомный'],
    'default format order'
);

$orderedConfig = $config;
$orderedConfig['SERVICES']['PRODUCT_FORMATS']['A4']['sortOrder'] = 10;
$orderedConfig['SERVICES']['PRODUCT_FORMATS']['A3']['sortOrder'] = 20;
$orderedMeta = (new SheetCalculator($orderedConfig))->meta();
assertSameValue(
    array_slice(array_map(static fn(array $row): string => (string)$row['id'], $orderedMeta['formats']), 0, 2),
    ['A4','A3'],
    'custom format order'
);
assertSameValue(
    array_map(static fn(array $row): string => (string)$row['id'], $orderedMeta['formats'])[count($orderedMeta['formats']) - 1],
    'Кастомный',
    'custom format is always last'
);

$metaJson = json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
if (str_contains($metaJson, '"price"') || str_contains($metaJson, '"cost"')) {
    fwrite(STDERR, "FAIL: public meta leaks price/cost fields\n");
    exit(1);
}

$override = $calc->calculate([
    'format' => 'A4',
    'quantity' => 100,
    'print_type' => '4+0',
    'paper_type' => 'Мелованная 115г',
    'post_processing' => [['name' => 'Биговка', 'count' => 1]],
    'logistics' => [],
    'main_markup_percentage' => 10,
], true);
assertNear((float)$override['admin']['pricing']['main_markup'], 213.5, 'admin override main markup');
assertNear((float)$override['admin']['pricing']['additional_services_markup'], 50.0, 'fixed 50 markup unaffected by slider');

echo "sheet_engine: OK\n";
