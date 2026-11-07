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

// Поиск по словам: все слова, в любом порядке и любых полях, формы слов, комментарий, период.
$letters = ['б', 'в', 'г', 'д', 'к', 'л', 'м', 'н', 'п', 'р', 'с', 'т'];
$client = 'Ромашкин' . implode('', array_map(static fn() => $letters[random_int(0, count($letters) - 1)], range(1, 4)));
$commented = $history->save('sheet', ['quantity' => 300] + $params, "Листовка {$marker}\nБумага: мелованная глянцевая\nТираж: 300 шт.\nЛаминация: матовая", false, "Клиент {$client}, тел. +7 (999) 123-45-67");
check($history->list("{$marker} 300")['total'] === 1, 'два слова: оба должны найтись');
check($history->list("300 {$marker}")['total'] === 1, 'порядок слов не важен');
check($history->list("{$marker} отсутствующееслово")['total'] === 0, 'одно слово не нашлось — записи нет');
check($history->list(mb_strtolower($client) . 'у глянцевую')['total'] === 1, 'формы слов: комментарий и текст');
check($history->list("\"бумага: мелованная\" {$marker}")['total'] === 1, 'фраза в кавычках');
check($history->list("\"мелованная бумага\" {$marker}")['total'] === 0, 'фраза ищется целиком');
check($history->list('+7 999 123 45 67')['items'][0]['id'] === $commented['id'], 'телефон целиком — по цифрам комментария');
$found = $history->list("{$marker} матовую");
check($found['terms'] === [$marker, 'матов'], 'сервер возвращает основы для подсветки');
check(str_contains($found['items'][0]['match'], 'Ламинация: матовая'), 'фрагмент текста, где нашлось слово');
check($history->list($marker)['items'][0]['match'] === '', 'совпадение в строке списка — фрагмент не нужен');
check($history->list('№' . $commented['id'])['items'][0]['id'] === $commented['id'], '№ — поиск по номеру');
$today = date('Y-m-d');
check($history->list($marker, '', 1, false, $today, $today)['total'] === 3, 'период: сегодня');
check($history->list($marker, '', 1, false, date('Y-m-d', strtotime('+1 day')), '')['total'] === 0, 'период: с завтрашнего дня');
check($history->list($marker, '', 1, false, '', date('Y-m-d', strtotime('-1 day')))['total'] === 0, 'период: по вчерашний день');
check($history->list($marker, '', 1, false, $today, date('Y-m-d', strtotime('-3 days')))['total'] === 3, 'период: даты в обратном порядке меняются местами');
check($history->list($marker, '', 1, false, '2026-02-31', 'мусор')['total'] === 3, 'неверная дата не ограничивает');
$history->delete($commented['id']);

$cmp = $history->recalculate($first['id'], false);
check($cmp['selling_price_then'] === $item['selling_price'] && $cmp['selling_price_now'] !== null, 'пересчёт по текущему прайсу');

try { $history->save('nope', $params, $text, false); check(false, 'неизвестный модуль'); } catch (RuntimeException) {}
try { $history->save('sheet', $params, '   ', false); check(false, 'пустой текст'); } catch (RuntimeException) {}

$history->delete($first['id']);
$history->delete($other['id']);
try { $history->get($first['id']); check(false, 'удалённый расчёт не открывается'); } catch (RuntimeException) {}

echo "history service: ok\n";
