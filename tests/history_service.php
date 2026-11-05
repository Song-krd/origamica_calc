<?php
declare(strict_types=1);

// Calculation history against a real (disposable) installation database.
if (getenv('CALC_DISPOSABLE_TEST') !== '1') {
    fwrite(STDERR, "Requires a disposable installation and CALC_DISPOSABLE_TEST=1.\n");
    exit(0);
}
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(true);

use CalcV2\Calculation\CalculationService;
use CalcV2\Calculation\HistoryService;

function check(bool $ok, string $label): void
{
    if (!$ok) throw new RuntimeException('history: ' . $label);
}

$calc = new CalculationService();
$history = new HistoryService($calc);
$meta = $calc->meta('sheet');
$format = array_key_first($meta['formats'] ?? []) ?? 'A4';
$params = ['format' => is_string($format) ? $format : 'A4', 'quantity' => 100, 'print_type' => '4+0', 'paper_type' => 'Мелованная 150г', 'post_processing' => [], 'logistics' => []];
$marker = 'проверка-истории-' . bin2hex(random_bytes(3));
$text = "Листовая продукция {$marker}\nТираж: 100 шт.";

$first = $history->save('sheet', $params, $text, true);
check(!$first['reused'] && $first['id'] > 0, 'новый расчёт получает номер');
$again = $history->save('sheet', $params, $text, true);
check($again['reused'] && $again['id'] === $first['id'], 'повторное копирование того же расчёта не плодит записи');
$other = $history->save('sheet', ['quantity' => 200] + $params, $text, false);
check($other['id'] !== $first['id'], 'другие параметры — новая запись');

$item = $history->get($first['id']);
check($item['copied_text'] === $text && $item['mode'] === 'admin', 'текст и режим сохранены');
check(is_float($item['selling_price']) && $item['selling_price'] > 0, 'сумма посчитана сервером');
$raw = \CalcV2\Database::connection()->prepare('SELECT `result_json` FROM `' . \CalcV2\Database::table('calculations') . '` WHERE `id`=?');
$raw->execute([$first['id']]);
check(!array_key_exists('admin', json_decode((string)$raw->fetchColumn(), true)), 'себестоимость не попадает в историю');

$found = $history->list($marker);
check($found['total'] === 2, 'поиск по тексту');
check($history->list((string)$first['id'])['items'][0]['id'] === $first['id'], 'поиск по номеру');
check($history->list('', 'film')['total'] === count(array_filter($history->list('', 'film')['items'], fn($i) => $i['module'] === 'film')), 'фильтр по калькулятору');
check($history->list('100%_')['total'] === 0, 'символы % и _ ищутся буквально');

$cmp = $history->recalculate($first['id'], false);
check($cmp['selling_price_then'] === $item['selling_price'] && $cmp['selling_price_now'] !== null, 'пересчёт по текущему прайсу');

try { $history->save('nope', $params, $text, false); check(false, 'неизвестный модуль'); } catch (RuntimeException) {}
try { $history->save('sheet', $params, '   ', false); check(false, 'пустой текст'); } catch (RuntimeException) {}

$history->delete($first['id']);
$history->delete($other['id']);
try { $history->get($first['id']); check(false, 'удалённый расчёт не открывается'); } catch (RuntimeException) {}

echo "history service: ok\n";
