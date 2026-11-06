<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/Calculation/Digital/BrochureCalculator.php';

use CalcV2\Calculation\Digital\BrochureCalculator;

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(__DIR__ . '/../database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$calc = new BrochureCalculator($config);

function brochureNear(float $actual, float $expected, string $label, float $eps = 0.011): void {
    if (abs($actual - $expected) > $eps) {
        throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
    }
}
function brochureSame(mixed $actual, mixed $expected, string $label): void {
    if ($actual !== $expected) {
        throw new RuntimeException("{$label}: ожидалось " . var_export($expected, true) . ', получено ' . var_export($actual, true));
    }
}

$staple = [
    'format'=>'A5','quantity'=>10,'block_pages'=>12,'binding_side'=>'long','binding'=>'Скоба (брошюровка)',
    'block_paper'=>'Мелованная 115г','block_print'=>'4+4','block_lamination'=>'','has_cover'=>false,
    'post_processing'=>[],'logistics'=>[],
];
$manager = $calc->calculate($staple, false);
if (isset($manager['admin']) || array_key_exists('cost', $manager)) {
    throw new RuntimeException('manager response leaks internal prices');
}
$r = $calc->calculate($staple, true);
brochureSame($r['calculation_block_pages'], 12, 'staple pages');
brochureSame($r['sheets']['block'], 15, 'staple block sheets');
brochureNear((float)$r['admin']['cost']['total'], 1115.50, 'staple total cost');
brochureNear((float)$r['admin']['cost']['assembly'], 145.50, 'staple assembly');
brochureNear((float)$r['selling_price'], 2200.00, 'staple selling');

$combined = [
    'format'=>'A4','quantity'=>5,'block_pages'=>22,'binding_side'=>'long','binding'=>'Пружина металлическая',
    'block_paper'=>'Мелованная 150г','block_print'=>'4+4','block_lamination'=>'','has_cover'=>true,
    'cover_paper'=>'Мелованная 150г','cover_print'=>'4+4','cover_lamination'=>'Ламинация матовая (30 мкм)',
    'post_processing'=>[],'logistics'=>[],
];
$r2 = $calc->calculate($combined, true);
brochureSame($r2['layout']['cover_combined_with_block'], true, 'combined cover layout');
brochureSame($r2['sheets']['block'], 30, 'combined sheets');
brochureSame($r2['sheets']['cover'], 0, 'combined cover sheets');
brochureSame($r2['sheets']['cover_lamination'], 3, 'cover lamination physical sheets');
brochureNear((float)$r2['admin']['cost']['total'], 2616.25, 'combined total cost');
brochureNear((float)$r2['selling_price'], 4900.00, 'combined selling');

$services = [
    'format'=>'A5','quantity'=>7,'block_pages'=>11,'binding_side'=>'short','binding'=>'Пружина пластиковая',
    'block_paper'=>'Офсетная 80г','block_print'=>'4+0','block_lamination'=>'Ламинация глянец (30 мкм)','has_cover'=>true,
    'cover_paper'=>'Мелованная 300г','cover_print'=>'4+0','cover_lamination'=>'Ламинация матовая (30 мкм)',
    'post_processing'=>[['name'=>'Нумерация','count'=>1],['name'=>'Скругление углов','count'=>4]],
    'logistics'=>['Доставка'],
];
$r3 = $calc->calculate($services, true);
brochureSame($r3['calculation_block_pages'], 11, 'single-sided spring pages');
brochureSame($r3['sheets']['total'], 24, 'service case sheets');
brochureNear((float)$r3['admin']['cost']['post_processing'], 31.50, 'service cost');
brochureNear((float)$r3['admin']['cost']['logistics'], 500.00, 'logistics');
brochureNear((float)$r3['admin']['cost']['total'], 3370.98, 'service total display');
brochureNear((float)$r3['selling_price'], 5850.00, 'service selling');
if (($r3['production_time']['label'] ?? '') !== '3–4 раб. дня') {
    throw new RuntimeException('production time mismatch');
}

$invalidStaple = $staple;
$invalidStaple['block_pages'] = 38;
try {
    $calc->calculate($invalidStaple, true);
    throw new RuntimeException('staple non-multiple pages must be rejected');
} catch (RuntimeException $e) {
    if ($e->getMessage() !== 'Для брошюры на скобе количество полос должно быть кратно 4.') {
        throw $e;
    }
}

$validStapleCover = $staple;
$validStapleCover['block_pages'] = 40;
$validStapleCover['has_cover'] = true;
$validStapleCover['cover_paper'] = 'Мелованная 300г';
$validStapleCover['cover_print'] = '4+4';
$validStapleCover['cover_lamination'] = '';
$r4 = $calc->calculate($validStapleCover, true);
brochureSame($r4['calculation_block_pages'], 40, 'staple valid page multiple');
brochureSame($r4['page_adjusted'], false, 'staple does not auto-adjust pages');
brochureSame($r4['sheets']['block'], 50, 'staple block sheets');
brochureSame($r4['sheets']['cover'], 5, 'staple cover sheets');

$adminOff = $staple;
$adminOff['assembly_enabled'] = false;
$r5 = $calc->calculate($adminOff, true);
brochureNear((float)$r5['admin']['cost']['assembly'], 0.0, 'admin assembly disable');
$managerCannotDisable = $calc->calculate($adminOff, false);
brochureSame($managerCannotDisable['assembly_enabled'], true, 'manager cannot disable assembly');


// dev.15: UI/API can send the total page count. A separate cover consumes 4 pages,
// while the calculation engine continues to calculate the remaining block pages.
$totalPages = $staple;
unset($totalPages['block_pages']);
$totalPages['total_pages'] = 24;
$totalPages['has_cover'] = true;
$totalPages['cover_paper'] = 'Мелованная 300г';
$totalPages['cover_print'] = '4+4';
$totalPages['cover_lamination'] = '';
$rTotal = $calc->calculate($totalPages, true);
brochureSame($rTotal['requested_total_pages'], 24, 'total pages requested');
brochureSame($rTotal['requested_block_pages'], 20, 'total pages derive block pages');
brochureSame($rTotal['cover_page_count'], 4, 'separate cover page count');
brochureSame($rTotal['calculation_total_pages'], 24, 'total pages calculation');

$invalidTotal = $totalPages;
$invalidTotal['total_pages'] = 25;
try {
    $calc->calculate($invalidTotal, true);
    throw new RuntimeException('staple total pages not divisible by four must be rejected');
} catch (RuntimeException $e) {
    if ($e->getMessage() !== 'Для брошюры на скобе количество полос должно быть кратно 4.') {
        throw $e;
    }
}

// Spring binding accepts an arbitrary number of pages; duplex printing may leave
// the last physical sheet blank on one side instead of changing the page count.
$oddSpring = $combined;
$oddSpring['block_pages'] = 21;
$rOddSpring = $calc->calculate($oddSpring, true);
brochureSame($rOddSpring['requested_block_pages'], 21, 'spring requested odd pages');
brochureSame($rOddSpring['calculation_block_pages'], 21, 'spring preserves odd pages');
brochureSame($rOddSpring['page_adjusted'], false, 'spring has no page normalization');

$meta = $calc->meta();
$metaJson = json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
if (str_contains($metaJson, '"price"') || str_contains($metaJson, '"cost"')) {
    throw new RuntimeException('public meta leaks price/cost fields');
}

$override = $staple;
$override['main_markup_percentage'] = 10;
$r6 = $calc->calculate($override, true);
brochureNear((float)$r6['admin']['pricing']['main_markup'], 111.55, 'admin markup override');

echo "brochure_engine: OK\n";
