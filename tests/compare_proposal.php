<?php
declare(strict_types=1);

// Сравнение тиражей и расчёт предложения без БД: движок — калькуляторы на seed-прайсе.
foreach (glob(dirname(__DIR__) . '/app/Calculation/*.php') as $file) require_once $file;
foreach (glob(dirname(__DIR__) . '/app/Calculation/Digital/*.php') as $file) require_once $file;
foreach (glob(dirname(__DIR__) . '/app/Calculation/Wideformat/*.php') as $file) require_once $file;
require_once dirname(__DIR__) . '/app/Config/AppConfig.php';

use CalcV2\Calculation\ComparisonService;
use CalcV2\Calculation\Digital\BrochureCalculator;
use CalcV2\Calculation\Digital\CalendarCalculator;
use CalcV2\Calculation\Digital\NotepadCalculator;
use CalcV2\Calculation\Digital\SheetCalculator;
use CalcV2\Calculation\HistoryService;
use CalcV2\Calculation\ProposalException;
use CalcV2\Calculation\ProposalService;

function ok(bool $cond, string $label): void
{
    if (!$cond) { fwrite(STDERR, "FAIL: {$label}\n"); exit(1); }
}
function throws(callable $fn, string $label): string
{
    try { $fn(); } catch (RuntimeException $e) { return $e->getMessage(); }
    fwrite(STDERR, "FAIL: ожидалась ошибка — {$label}\n");
    exit(1);
}

require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$engine = static function (string $module, array $params, bool $isAdmin) use ($config): array {
    $calc = match ($module) {
        'sheet' => new SheetCalculator($config),
        'notepad' => new NotepadCalculator($config),
        'brochure' => new BrochureCalculator($config),
        'calendar' => new CalendarCalculator($config),
    };
    return $calc->calculate($params, $isAdmin) + ['config_version' => 7];
};
$compare = new ComparisonService(null, $engine);
$proposal = new ProposalService(null, $engine);

$sheet = ['format' => 'A4', 'quantity' => 100, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г', 'post_processing' => [['name' => 'Биговка', 'count' => 1]], 'logistics' => []];
$notepad = ['format' => 'A5', 'quantity' => 50, 'pages' => 50, 'orientation' => 'long', 'cover_paper' => 'Мелованная 300г', 'cover_print' => '4+0', 'block_paper' => 'Офсетная 80г', 'block_print' => '1+0', 'binding' => 'Пружина металлическая'];
$calendar = ['product_type' => 'mini-3-in-1', 'quantity' => 50, 'header_paper' => 'Мелованная 300г', 'header_print' => '4+0', 'header_lamination' => '', 'backing_mode' => 'ad', 'backing_paper' => 'Мелованная 300г', 'backing_print' => '4+0', 'backing_lamination' => '', 'block_type' => 'individual', 'block_stock' => 0, 'block_pricing_mode' => 'usage', 'block_paper' => 'Мелованная 150г', 'cursor_enabled' => true, 'assembly_enabled' => true, 'logistics' => []];

// 1. Каждый вариант совпадает с отдельным расчётом тех же параметров.
foreach ([['sheet', $sheet, [100, 200, 500]], ['notepad', $notepad, [10, 50, 100]], ['calendar', $calendar, [30, 50, 100]]] as [$module, $params, $quantities]) {
    $cmp = $compare->compare($module, $params, $quantities, false);
    ok(count($cmp['variants']) === 3 && $cmp['alternatives'] === true, "{$module}: три варианта-альтернативы");
    foreach ($cmp['variants'] as $variant) {
        $single = $engine($module, ['quantity' => $variant['requested_quantity']] + $params, false);
        ok($variant['ok'] && $variant['selling_price'] === round((float)$single['selling_price'], 2), "{$module} {$variant['requested_quantity']}: итог как в отдельном расчёте");
        ok($variant['price_per_piece'] === round((float)$single['price_per_piece'], 2), "{$module}: цена за единицу как в отдельном расчёте");
        ok(($variant['production_time']['label'] ?? '') === ($single['production_time']['label'] ?? ''), "{$module}: срок как в отдельном расчёте");
    }
}

// Расчётный тираж, отличающийся от запрошенного, показывается явно.
$odd = $compare->compare('sheet', $sheet, [101, 100], false);
$adjusted = array_values(array_filter($odd['variants'], static fn($v) => $v['quantity_adjusted']));
ok($adjusted === [] || $adjusted[0]['calculation_quantity'] !== $adjusted[0]['requested_quantity'], 'расчётный и запрошенный тираж различаются явно');
$step = $engine('sheet', ['quantity' => 101] + $sheet, false);
ok($odd['variants'][0]['calculation_quantity'] === (int)$step['calculation_quantity'] && $odd['variants'][0]['requested_quantity'] === 101, 'оба тиража переданы');

// Менеджер не получает закрытых данных, администратор их в сравнении тоже не видит.
$json = json_encode($compare->compare('sheet', $sheet, [100, 200], true), JSON_UNESCAPED_UNICODE);
foreach (['admin', 'cost', 'profit', 'purchase', 'себестоим'] as $word) ok(!str_contains($json, $word), "в сравнении нет «{$word}»");

// Дубли убираются, границы проверяются.
$dup = $compare->compare('sheet', $sheet, [100, '100', 200, 200.0], false);
ok(count($dup['variants']) === 2 && $dup['removed_duplicates'] === 2, 'дубли убраны');
throws(fn() => $compare->compare('sheet', $sheet, [100], false), 'один тираж');
throws(fn() => $compare->compare('sheet', $sheet, [100, 100], false), 'два одинаковых тиража — это один');
throws(fn() => $compare->compare('sheet', $sheet, [1, 2, 3, 4, 5, 6], false), 'шесть тиражей');
throws(fn() => $compare->compare('sheet', $sheet, [100, 0], false), 'нулевой тираж');
throws(fn() => $compare->compare('sheet', $sheet, [100, -5], false), 'отрицательный тираж');
throws(fn() => $compare->compare('sheet', $sheet, [100, 'abc'], false), 'нечисловой тираж');
throws(fn() => $compare->compare('sheet', $sheet, [100, 1.5], false), 'дробный тираж');
throws(fn() => $compare->compare('sheet', $sheet, [100, 2000000], false), 'слишком большой тираж');
throws(fn() => $compare->compare('sheet', $sheet, '100,200', false), 'не список');
throws(fn() => $compare->compare('film', $sheet, [100, 200], false), 'широкоформатный модуль не сравнивается');

// Ошибка одного варианта не скрывает остальные.
$failing = new ComparisonService(null, static function (string $m, array $p, bool $a) use ($engine): array {
    if ($p['quantity'] === 200) throw new RuntimeException('Тираж не поддерживается.');
    if ($p['quantity'] === 300) throw new LogicException('внутренняя ошибка с параметрами ' . json_encode($p));
    return $engine($m, $p, $a);
});
$mixed = $failing->compare('sheet', $sheet, [100, 200, 300, 500], false);
ok($mixed['variants'][0]['ok'] && !$mixed['variants'][1]['ok'] && !$mixed['variants'][2]['ok'] && $mixed['variants'][3]['ok'], 'частичная ошибка не скрывает остальные');
ok($mixed['variants'][1]['error'] === 'Тираж не поддерживается.' && !str_contains($mixed['variants'][2]['error'], 'параметрами'), 'внутренняя ошибка не раскрывается');

// 2. Итог предложения — сумма конечных цен позиций без повторных начислений.
$items = [
    ['module' => 'sheet', 'title' => 'Визитки', 'params' => $sheet],
    ['module' => 'sheet', 'title' => 'Листовки', 'params' => ['quantity' => 1000, 'logistics' => ['Доставка']] + $sheet],
    ['module' => 'notepad', 'title' => '', 'params' => $notepad],
    ['module' => 'calendar', 'title' => 'Календари', 'params' => $calendar],
];
$view = $proposal->calculate($items, false);
ok($view['ok'] && count($view['items']) === 4 && $view['errors'] === [], 'предложение рассчитано');
$sumCents = 0;
foreach ($items as $i => $item) {
    $single = $engine($item['module'], $item['params'], false);
    ok($view['items'][$i]['selling_price'] === round((float)$single['selling_price'], 2), "позиция {$i}: цена как в отдельном расчёте");
    $sumCents += (int)round(round((float)$single['selling_price'], 2) * 100);
}
ok((int)round($view['total'] * 100) === $sumCents, 'итог равен сумме конечных цен позиций');
ok($view['config_version'] === 7, 'одна редакция прайса');
ok($view['items'][2]['title'] !== '' && str_contains($view['items'][2]['title'], 'Блокноты'), 'название по умолчанию');
ok($view['delivery_items'] === [1], 'доставка помечена только в позиции, где она включена');
ok(!array_key_exists('unit_total', $view) && !array_key_exists('avg_price', $view), 'нет общей цены за единицу');
ok($view['items'][0]['production_time'] !== '' && !isset($view['production_time_total']), 'сроки показаны отдельно');
$doubled = $proposal->calculate([$items[1], $items[1]], false);
ok($doubled['delivery_items'] === [0, 1], 'доставка в нескольких позициях показана явно, не удалена');
ok((int)round($doubled['total'] * 100) === 2 * (int)round($view['items'][1]['selling_price'] * 100), 'доставка учтена по одному разу в каждой позиции');
ok(str_contains((string)$view['text'], 'Итого по предложению') && str_contains((string)$view['text'], '1. Визитки'), 'текст предложения');
ok(!str_contains((string)$view['text'], 'омментари'), 'в тексте для клиента нет комментария');

// Цена, показанная менеджеру, отличается от серверной — возвращается разница.
$expected = ['total' => $view['total'], 'config_version' => 7, 'items' => array_column($view['items'], 'selling_price')];
ok($proposal->calculate($items, false, $expected)['changes'] === null, 'цены не менялись — расхождений нет');
$expected['items'][1] += 10;
$expected['total'] += 10;
$changed = $proposal->calculate($items, false, $expected)['changes'];
ok($changed !== null && $changed['items'][0]['index'] === 1 && $changed['total'] !== null, 'изменение цены обнаружено');
$expected['config_version'] = 6;
ok($proposal->calculate($items, false, $expected)['changes']['config_version'] === ['was' => 6, 'now' => 7], 'смена редакции прайса обнаружена');

// Ошибка одной позиции: предложение не считается полным.
$partial = $proposal->calculate([$items[0], ['module' => 'sheet', 'title' => 'Плохая', 'params' => ['quantity' => 100] + ['format' => 'нет такого'] + $sheet]], false);
ok(!$partial['ok'] && $partial['total'] === null && $partial['text'] === null && count($partial['errors']) === 1 && $partial['errors'][0]['index'] === 1, 'ошибка позиции не даёт «полный» итог');
ok(count($partial['items']) === 1, 'остальные позиции остаются рассчитанными');

// Некорректные данные.
throws(fn() => $proposal->calculate([], false), 'пустое предложение');
throws(fn() => $proposal->calculate('x', false), 'items не список');
throws(fn() => $proposal->calculate(array_fill(0, 31, $items[0]), false), 'слишком много позиций');
ok($proposal->calculate([['module' => 'film', 'params' => []]], false)['errors'][0]['index'] === 0, 'широкоформатный модуль отклонён');
ok($proposal->calculate(['строка'], false)['errors'] !== [], 'позиция не массив');
ok($proposal->calculate([['module' => 'sheet', 'title' => '<b>x</b>', 'params' => $sheet]], false)['items'][0]['title'] === '<b>x</b>', 'название хранится как текст (экранируется при выводе)');

// Менеджер: ручной процент администратора отброшен, закрытых полей нет.
$withMarkup = $proposal->calculate([['module' => 'sheet', 'params' => ['main_markup_percentage' => 5] + $sheet]], false);
ok(!isset($withMarkup['items'][0]['params']['main_markup_percentage']), 'ручная наценка не принимается от менеджера');
$managerJson = json_encode($proposal->calculate($items, false), JSON_UNESCAPED_UNICODE);
foreach (['"admin"', 'cost', 'profit', 'purchase', 'себестоим', 'закуп'] as $word) ok(!str_contains($managerJson, $word), "в предложении менеджера нет «{$word}»");

// Комментарий: нормализация, ограничение, индекс поиска.
ok(HistoryService::normalizeComment("  Иван\r\nповторный заказ  ") === "Иван\nповторный заказ", 'комментарий: переводы строк и пробелы');
ok(HistoryService::normalizeComment("a\x00b\x07c") === 'abc', 'комментарий: управляющие символы убраны');
ok(HistoryService::normalizeComment(str_repeat('я', 1000)) !== '', '1000 символов допустимо');
throws(fn() => HistoryService::normalizeComment(str_repeat('я', 1001)), '1001 символ');
throws(fn() => HistoryService::normalizeComment("\xff\xfe"), 'некорректный UTF-8 даёт понятную ошибку, а не 500');
[$search, $digits] = HistoryService::commentIndex('Баракуда +7 (999) 123-45-67, доп. 8-800-555-35-35');
ok($search === 'баракуда +7 (999) 123-45-67, доп. 8-800-555-35-35', 'нижний регистр');
ok(str_contains($digits, '79991234567') && str_contains($digits, '88005553535'), 'цифры телефонов выделены');
ok(!str_contains($digits, '799912345678800'), 'разные телефоны не склеиваются');
ok(HistoryService::commentIndex('<script>alert(1)</script>')[1] === '', 'без цифр нет индекса телефонов');

echo "compare and proposal engine: ok\n";
