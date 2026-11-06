<?php
declare(strict_types=1);

// Цена заказа не должна падать при росте тиража на границах диапазонов тарифа печати.
foreach (['Sheet', 'Notepad', 'Brochure', 'Calendar'] as $name) {
    require_once dirname(__DIR__) . "/app/Calculation/Digital/{$name}Calculator.php";
}

use CalcV2\Calculation\Digital\{BrochureCalculator, CalendarCalculator, NotepadCalculator, SheetCalculator};

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги

function assertNonDecreasing(string $label, iterable $series): void
{
    $prev = null;
    foreach ($series as $x => $price) {
        if ($prev !== null && $price + 0.0001 < $prev) {
            throw new RuntimeException("{$label}: цена упала при x={$x}: {$prev} -> {$price}");
        }
        $prev = $price;
    }
    echo "OK {$label}\n";
}

$sheet = new SheetCalculator($config);
foreach (['4+0', '4+4', '1+0', '1+1'] as $print) {
    assertNonDecreasing("sheet {$print}", (function () use ($sheet, $print) {
        for ($q = 1; $q <= 1000; $q++) {
            yield $q => $sheet->calculate(['format' => 'A4', 'quantity' => $q, 'print_type' => $print, 'paper_type' => 'Мелованная 115г'])['selling_price'];
        }
    })());
}

// Конкретная регрессия: тираж 98 (49 листов) не дороже тиража 99 (50 листов).
$p98 = $sheet->calculate(['format' => 'A4', 'quantity' => 98, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г'])['selling_price'];
$p99 = $sheet->calculate(['format' => 'A4', 'quantity' => 99, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г'])['selling_price'];
assert($p98 <= $p99, "sheet 98 ({$p98}) дороже 99 ({$p99})");

// Себестоимость остаётся строго по тарифу поставщика: 49 листов × 40 ₽, а не 50 × 35 ₽.
$adminRow = $sheet->calculate(['format' => 'A4', 'quantity' => 98, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г'], true)['admin'];
assert(abs((float)$adminRow['print']['cost'] - 1960.0) < 0.01, 'себестоимость печати 98 шт. должна быть 1960, а не ' . $adminRow['print']['cost']);
assert(abs((float)$adminRow['print']['price_per_sheet'] - 40.0) < 0.01, 'тариф поставщика должен остаться 40 ₽/лист');
assert(abs((float)$adminRow['cost']['total'] - 2303.0) < 0.01, 'общая себестоимость 98 шт.: ' . $adminRow['cost']['total']);
echo "OK sheet cost is real supplier cost\n";

$notepad = new NotepadCalculator($config);
$notepadBase = ['format' => 'A5', 'pages' => 50, 'cover_paper' => 'Мелованная 300г', 'cover_print' => '4+0', 'block_paper' => 'Офсетная 80г', 'block_print' => '1+0', 'binding' => 'Пружина металлическая', 'orientation' => 'long'];
assertNonDecreasing('notepad quantity', (function () use ($notepad, $notepadBase) {
    for ($q = 1; $q <= 400; $q++) yield $q => $notepad->calculate(['quantity' => $q] + $notepadBase)['selling_price'];
})());
assertNonDecreasing('notepad pages', (function () use ($notepad, $notepadBase) {
    for ($p = 10; $p <= 200; $p++) yield $p => $notepad->calculate(['quantity' => 20, 'pages' => $p] + $notepadBase)['selling_price'];
})());

$brochure = new BrochureCalculator($config);
$brochureBase = ['format' => 'A5', 'block_pages' => 12, 'binding_side' => 'long', 'binding' => 'Скоба (брошюровка)', 'block_paper' => 'Мелованная 115г', 'block_print' => '4+4', 'block_lamination' => '', 'has_cover' => false, 'post_processing' => [], 'logistics' => []];
assertNonDecreasing('brochure quantity', (function () use ($brochure, $brochureBase) {
    for ($q = 1; $q <= 1500; $q++) yield $q => $brochure->calculate(['quantity' => $q] + $brochureBase)['selling_price'];
})());
assertNonDecreasing('brochure pages', (function () use ($brochure, $brochureBase) {
    for ($p = 4; $p <= 200; $p += 4) yield $p => $brochure->calculate(['quantity' => 30, 'block_pages' => $p] + $brochureBase)['selling_price'];
})());

$calendar = new CalendarCalculator($config);
assertNonDecreasing('calendar quantity', (function () use ($calendar) {
    for ($q = 1; $q <= 600; $q++) {
        yield $q => $calendar->calculate([
            'product_type' => 'mini-quarterly-3-blocks', 'quantity' => $q,
            'header_paper' => 'Мелованная 300г', 'header_print' => '4+0', 'header_lamination' => '',
            'panels' => [
                ['mode' => 'ad', 'paper' => 'Мелованная 300г', 'print' => '4+0', 'lamination' => ''],
                ['mode' => 'ad', 'paper' => 'Мелованная 300г', 'print' => '4+0', 'lamination' => ''],
                ['mode' => 'ad', 'paper' => 'Мелованная 300г', 'print' => '4+0', 'lamination' => ''],
            ],
            'block_type' => 'standard', 'block_stock' => 0, 'block_pricing_mode' => 'usage', 'hanger_type' => 'none',
            'assembly_enabled' => true, 'logistics' => [],
        ], false)['selling_price'];
    }
})());

echo "print_tier_monotonic: все проверки пройдены\n";
