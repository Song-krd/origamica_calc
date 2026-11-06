<?php
declare(strict_types=1);

// «Настройки системы»: единый налог и общие доп. услуги для всех модулей (без БД).
require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
require_once dirname(__DIR__) . '/app/Calculation/Digital/SheetCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Digital/NotepadCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Digital/BrochureCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Digital/CalendarCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/FilmCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/BannerCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/OtherCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Wideformat/StickerCalculator.php';
require_once dirname(__DIR__) . '/app/Calculation/Laser/LaserCalculator.php';

use CalcV2\Calculation\Digital\NotepadCalculator;
use CalcV2\Calculation\Digital\SheetCalculator;
use CalcV2\Calculation\Laser\LaserCalculator;
use CalcV2\Calculation\SystemSettings;
use CalcV2\Calculation\Wideformat\BannerCalculator;
use CalcV2\Calculation\Wideformat\FilmCalculator;
use CalcV2\Calculation\Wideformat\OtherCalculator;
use CalcV2\Calculation\Wideformat\StickerCalculator;

function ok(bool $cond, string $label): void
{
    if (!$cond) { fwrite(STDERR, "FAIL: {$label}\n"); exit(1); }
}
function near(float $a, float $b, string $label): void
{
    ok(abs($a - $b) < 0.01, "{$label}: ожидалось {$b}, получено {$a}");
}
function throws(callable $fn, string $label): void
{
    try { $fn(); } catch (RuntimeException) { return; }
    fwrite(STDERR, "FAIL: ожидалась ошибка — {$label}\n");
    exit(1);
}
$seed = static fn(string $name): array => json_decode((string)file_get_contents(dirname(__DIR__) . "/database/seeds/{$name}.json"), true, 512, JSON_THROW_ON_ERROR);

// 1. Перенос со старого прайса: налог и доп. услуги цифровой печати → «Настройки системы».
$legacyDigital = ['TAX_RATE' => 0.06, 'SERVICES' => ['LOGISTICS' => [
    'Доставка' => ['price' => 500, 'modules' => ['sheet', 'notepad', 'brochure'], 'type' => 'fixed', 'unit' => 'заказ'],
    'Только блокноты' => ['price' => 100, 'modules' => ['notepad'], 'type' => 'fixed', 'unit' => 'заказ'],
]]];
$migrated = SystemSettings::normalize(['app_name' => 'X', 'tax_rate' => 0.07], $legacyDigital);
near((float)$migrated['taxes']['rate'], 0.06, 'налог берётся из прайса цифровой печати');
ok(!array_key_exists('tax_rate', $migrated), 'старое поле system.tax_rate убрано');
ok($migrated['app_name'] === 'X', 'прочие поля сохраняются');
ok($migrated['extra_services']['Доставка']['modules'] === ['sheet', 'brochure', 'calendar'], 'календарь сохраняет доступ к услугам листовой продукции, блокноты (не считали услуги) не добавляются');
ok($migrated['extra_services']['Только блокноты']['modules'] === [], 'услуга только для блокнотов переносится выключенной');
// Уже перенесённые настройки не перезаписываются прайсом модуля.
$kept = SystemSettings::normalize(['taxes' => ['rate' => 0.1], 'extra_services' => []], $legacyDigital);
near((float)$kept['taxes']['rate'], 0.1, 'сохранённый налог не перезаписывается');
ok($kept['extra_services'] === [], 'пустой список услуг остаётся пустым');

// 2. Валидация.
SystemSettings::validate(SystemSettings::seed());
throws(fn() => SystemSettings::validate(['taxes' => ['rate' => 0.6], 'extra_services' => []]), 'налог больше 50 %');
throws(fn() => SystemSettings::validate(['taxes' => ['rate' => -0.01], 'extra_services' => []]), 'отрицательный налог');
throws(fn() => SystemSettings::validate(['taxes' => ['rate' => 0.07], 'extra_services' => ['X' => ['price' => -1, 'type' => 'fixed', 'modules' => []]]]), 'отрицательная цена услуги');
throws(fn() => SystemSettings::validate(['taxes' => ['rate' => 0.07], 'extra_services' => ['X' => ['price' => 1, 'type' => 'per_sheet', 'modules' => []]]]), 'неизвестный способ расчёта');
throws(fn() => SystemSettings::validate(['taxes' => ['rate' => 0.07], 'extra_services' => ['X' => ['price' => 1, 'type' => 'fixed', 'modules' => ['nope']]]]), 'неизвестный модуль');

// 3. Один налог для всех модулей: прайсы модулей налог больше не задают.
$system = SystemSettings::seed();
$system['taxes']['rate'] = 0.1;
$system['extra_services'] = [
    'Доставка' => ['price' => 500, 'type' => 'fixed', 'unit' => 'заказ', 'modules' => ['sheet', 'notepad', 'film', 'banner', 'other', 'stickers', 'laser']],
    'Упаковка' => ['price' => 2, 'type' => 'per_piece', 'unit' => 'шт', 'modules' => ['laser', 'notepad']],
];
$digital = SystemSettings::apply('sheet', $seed('digital'), $system);
$wide = SystemSettings::apply('film', $seed('wideformat'), $system);
$laserConfig = SystemSettings::apply('laser', $seed('laser'), $system);
near((float)$digital['TAX_RATE'], 0.1, 'налог цифровой печати');
near((float)$wide['calculation']['tax_rate'], 0.1, 'налог широкого формата');
near((float)$laserConfig['TAX_RATE'], 0.1, 'налог гравировки');

/**
 * Услуга прибавляется к цене по своей стоимости, цена за штуку не меняется,
 * налог считается с итоговой выручки, менеджер не видит себестоимость услуги.
 *
 * @param callable(array,bool):array $run
 */
$check = static function (string $module, callable $run, array $input, float $servicePrice, string $unitKey = 'price_per_piece', string $taxPath = 'pricing.tax'): void {
    $plain = $run($input, true);
    $with = $run($input + ['logistics' => array_keys(is_array($input['_services'] ?? null) ? $input['_services'] : ['Доставка' => 1])], true);
    near((float)$with['selling_price'] - (float)$plain['selling_price'], $servicePrice, "{$module}: доп. услуга по своей стоимости");
    near((float)$with[$unitKey], (float)$plain[$unitKey], "{$module}: цена за штуку без доп. услуг");
    ok(($with['logistics_included'] ?? false) === true, "{$module}: признак доп. услуг");
    ok(($with['logistics_details'][0]['name'] ?? '') !== '', "{$module}: доп. услуга в результате");
    $tax = $with['admin'];
    foreach (explode('.', $taxPath) as $key) $tax = $tax[$key];
    near((float)$tax, (float)$with['selling_price'] * 0.1, "{$module}: налог 10 % от итоговой выручки");
    $manager = json_encode($run($input + ['logistics' => ['Доставка']], false), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    ok(!str_contains($manager, '"admin"') && !str_contains($manager, '"cost"'), "{$module}: менеджер не видит себестоимость");
};

$sheet = new SheetCalculator($digital);
$check('sheet', fn(array $i, bool $a) => $sheet->calculate($i, $a), ['format' => 'A4', 'quantity' => 100, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г', 'post_processing' => []], 500);

$notepad = new NotepadCalculator($digital);
$notepadInput = ['format' => 'A5', 'quantity' => 10, 'pages' => 50, 'orientation' => 'long', 'cover_paper' => 'Мелованная 300г', 'cover_print' => '4+0', 'cover_lamination' => '', 'block_paper' => 'Офсетная 80г', 'block_print' => '1+0', 'binding' => 'Пружина металлическая', 'post_processing' => []];
$check('notepad', fn(array $i, bool $a) => $notepad->calculate($i, $a), $notepadInput, 500);
ok(count($notepad->meta()['logistics']) === 2, 'блокноты: обе доступные услуги в meta');
$both = $notepad->calculate($notepadInput + ['logistics' => ['Доставка', 'Упаковка']], true);
$plainNotepad = $notepad->calculate($notepadInput, true);
near((float)$both['admin']['cost']['logistics'], 520, 'блокноты: услуга «за изделие» умножается на тираж');
$diff = (float)$both['selling_price'] - (float)$plainNotepad['selling_price'];
ok($diff >= 520 && $diff < 570, 'блокноты: как в листовой продукции, услуга входит в цену до округления до 50 ₽');

$film = new FilmCalculator($wide);
$check('film', fn(array $i, bool $a) => $film->calculate($i, $a), ['material_id' => 'plenka_white', 'quality_id' => 'interior', 'width_mm' => 1000, 'height_mm' => 1000, 'quantity' => 2, 'services' => []], 500, 'price_per_piece', 'selected.costs.tax');
$banner = new BannerCalculator($wide);
$check('banner', fn(array $i, bool $a) => $banner->calculate($i, $a), ['material_id' => 'banner_440', 'quality_id' => 'interior', 'width_mm' => 1000, 'height_mm' => 2000, 'quantity' => 1, 'services' => []], 500, 'price_per_piece', 'selected.costs.tax');
$other = new OtherCalculator($wide);
$check('other', fn(array $i, bool $a) => $other->calculate($i, $a), ['material_id' => 'other_poster_paper', 'quality_id' => 'interior', 'width_mm' => 1000, 'height_mm' => 1000, 'quantity' => 1, 'services' => []], 500, 'price_per_piece', 'selected.costs.tax');
$stickers = new StickerCalculator($wide);
$check('stickers', fn(array $i, bool $a) => $stickers->calculate($i, $a), ['material_id' => 'sticker_white', 'quality_id' => 'eco', 'calculation_mode' => 'area', 'print_area_m2' => 1, 'sticker_width_mm' => 50, 'sticker_height_mm' => 50], 500, 'price_per_sticker', 'costs.tax');

$laser = new LaserCalculator($laserConfig);
$laserInput = ['material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium', 'width_mm' => 70, 'height_mm' => 30, 'quantity' => 10, 'frame' => false];
$check('laser', fn(array $i, bool $a) => $laser->calculate($i, $a), $laserInput, 500);
$laserBoth = $laser->calculate($laserInput + ['logistics' => ['Доставка', 'Упаковка']], true);
near((float)$laserBoth['selling_price'] - (float)$laser->calculate($laserInput, true)['selling_price'], 520, 'гравировка: услуга «за изделие» умножается на тираж');
near((float)$laserBoth['admin']['pricing']['labour_profit'], (float)$laserBoth['selling_price'] - (float)$laserBoth['admin']['pricing']['tax'] - (float)$laserBoth['admin']['cost']['total'], 'гравировка: прибыль = цена − налог − себестоимость с услугами');

// 4. Услуга доступна только в отмеченных модулях.
ok($laser->meta()['logistics'] !== [], 'гравировка: услуги в meta');
throws(fn() => (new BannerCalculator($wide))->calculate(['material_id' => 'banner_440', 'quality_id' => 'interior', 'width_mm' => 1000, 'height_mm' => 2000, 'quantity' => 1, 'services' => [], 'logistics' => ['Упаковка']], false), 'услуга не отмечена для баннеров');
ok((new SheetCalculator(SystemSettings::apply('sheet', $seed('digital'), ['taxes' => ['rate' => 0.07], 'extra_services' => []])))->meta()['logistics'] === [], 'без услуг список пуст');

echo "System settings OK\n";
