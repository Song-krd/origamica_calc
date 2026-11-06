<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/Calculation/Digital/NotepadCalculator.php';

use CalcV2\Calculation\Digital\NotepadCalculator;

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(__DIR__ . '/../database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$calc = new NotepadCalculator($config);

function closeEnough(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.001) {
        throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
    }
}

$base = [
    'format' => 'A5',
    'quantity' => 10,
    'pages' => 50,
    'orientation' => 'long',
    'cover_paper' => 'Мелованная 300г',
    'cover_print' => '4+0',
    'cover_lamination' => '',
    'block_paper' => 'Офсетная 80г',
    'block_print' => '1+0',
    'binding' => 'Пружина металлическая',
    'post_processing' => [],
];
$manager = $calc->calculate($base, false);
if (isset($manager['admin'])) { throw new RuntimeException('manager response leaks admin block'); }
if (array_key_exists('cost', $manager)) { throw new RuntimeException('manager response leaks cost'); }
$r = $calc->calculate($base, true);
closeEnough((float)$r['admin']['cost']['cover_paper'], 100.0, 'cover paper');
closeEnough((float)$r['admin']['cost']['cover_print'], 175.0, 'cover print');
closeEnough((float)$r['admin']['cost']['block_paper'], 750.0, 'block paper');
closeEnough((float)$r['admin']['cost']['block_print'], 4500.0, 'block print legacy coefficient');
closeEnough((float)$r['admin']['cost']['binding'], 350.0, 'binding');
closeEnough((float)$r['admin']['cost']['total'], 5875.0, 'total cost');
closeEnough((float)$r['admin']['pricing']['markup_total'], 4370.0, 'markup');
closeEnough((float)$r['selling_price'], 10250.0, 'selling price');

$laminated = $base;
$laminated['cover_lamination'] = 'Ламинация матовая (30 мкм)';
$laminated['post_processing'] = ['Нумерация', 'Скругление углов'];
$r2 = $calc->calculate($laminated, true);
// Ламинация: 5 листов × 50 = 250; нумерация 10 × 0.5 = 5; скругление 10 × 4 × 1 = 40.
closeEnough((float)$r2['admin']['cost']['cover_lamination'], 250.0, 'lamination');
closeEnough((float)$r2['admin']['cost']['post_processing'], 45.0, 'services');
closeEnough((float)$r2['admin']['cost']['total'], 6170.0, 'total with services');
if (($r2['production_time']['label'] ?? '') !== '3–4 раб. дня') {
    throw new RuntimeException('production time mismatch');
}

$custom = $base;
$custom['format'] = 'Кастомный';
$custom['width'] = 100;
$custom['height'] = 100;
$custom['quantity'] = 3;
$custom['pages'] = 10;
$r3 = $calc->calculate($custom, true);
if ((int)$r3['format']['pieces_per_sheet'] !== 12) {
    throw new RuntimeException('custom layout mismatch');
}
if ((int)$r3['sheets']['cover'] !== 1 || (int)$r3['sheets']['block'] !== 3) {
    throw new RuntimeException('custom sheets mismatch');
}

echo "notepad_engine: OK\n";
