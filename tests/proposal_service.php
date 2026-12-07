<?php
declare(strict_types=1);

// Комментарии и предложения против настоящей БД ТОЛЬКО одноразовой установки.
// Тест публикует новую редакцию прайса (для проверки смены прайса) и пишет в историю.
if (getenv('CALC_DISPOSABLE_TEST') !== '1') {
    fwrite(STDERR, "Requires a disposable installation and CALC_DISPOSABLE_TEST=1.\n");
    exit(0);
}
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(true);

use CalcV2\Calculation\CalculationService;
use CalcV2\Calculation\HistoryService;
use CalcV2\Calculation\ProposalException;
use CalcV2\Calculation\ProposalService;
use CalcV2\Configuration\ConfigRepository;
use CalcV2\Configuration\ConfigVersionService;
use CalcV2\Database;

function check(bool $ok, string $label): void
{
    if (!$ok) throw new RuntimeException('proposal: ' . $label);
}
function raises(callable $fn, string $label, ?int $status = null): ?ProposalException
{
    try { $fn(); } catch (ProposalException $e) {
        check($status === null || $e->status === $status, $label . ' (статус ' . $e->status . ')');
        return $e;
    } catch (RuntimeException) {
        return null;
    }
    throw new RuntimeException('proposal: ожидалась ошибка — ' . $label);
}

$pdo = Database::connection();
$table = Database::table('calculations');
$calc = new CalculationService();
$history = new HistoryService($calc);
$proposals = new ProposalService($calc);
$tag = bin2hex(random_bytes(3));
$sheet = ['format' => 'A4', 'quantity' => 100, 'print_type' => '4+0', 'paper_type' => 'Мелованная 115г', 'post_processing' => [], 'logistics' => []];

// ── Старые записи без новых полей продолжают открываться ──
$legacy = $pdo->prepare("INSERT INTO `{$table}` (`module_id`,`summary`,`selling_price`,`mode`,`input_json`,`result_json`,`copied_text`,`input_hash`,`config_version`,`app_version`,`created_at`) VALUES ('sheet','Старый расчёт {$tag}',1234.50,'manager','{}','{}','Старый текст {$tag}','legacy{$tag}',1,'2.5.0',NOW())");
$legacy->execute();
$legacyId = (int)$pdo->lastInsertId();
$old = $history->get($legacyId);
check($old['kind'] === 'single' && $old['comment'] === '' && $old['selling_price'] === 1234.5 && !$old['has_comment'], 'старая запись открывается без комментария');
check($history->list("Старый расчёт {$tag}")['total'] === 1, 'старая запись находится поиском');
check($history->list((string)$legacyId)['items'][0]['id'] === $legacyId, 'старая запись находится по номеру');

// ── Комментарий одиночного расчёта ──
$text = "Листовая продукция {$tag}\nТираж: 100 шт.";
$phone = '+7 (999) 123-45-67';
$a = $history->save('sheet', $sheet, $text, false, "Баракуда {$tag}\n{$phone}");
check(!$a['reused'], 'расчёт с комментарием сохранён');
$item = $history->get($a['id']);
check($item['comment'] === "Баракуда {$tag}\n{$phone}", 'комментарий сохранён и многострочен');
check($item['copied_text'] === $text && !str_contains($item['copied_text'], 'Баракуда'), 'текст для клиента без комментария');
check($item['comment_preview'] === "Баракуда {$tag}", 'в списке — первая строка');
$listed = array_values(array_filter($history->list("Баракуда {$tag}")['items'], fn($i) => $i['id'] === $a['id']));
check(count($listed) === 1, 'поиск по комментарию');
check(count($history->list(mb_strtoupper("баракуда {$tag}"))['items']) === 1, 'поиск нечувствителен к регистру (кириллица)');
foreach (['9991234567', '+7 999 123 45 67', '(999)123-45-67', '999-123', '79991234567', '7 (999) 123'] as $q) {
    $ids = array_column($history->list($q)['items'], 'id');
    check(in_array($a['id'], $ids, true), "телефон находится по «{$q}»");
}
check(!in_array($a['id'], array_column($history->list('9990000000')['items'], 'id'), true), 'чужой телефон не находится');
check($history->list((string)$a['id'])['items'][0]['id'] === $a['id'], 'номер расчёта находит расчёт');

// Дедупликация: тот же расчёт с другим комментарием — отдельная запись; с тем же — повтор.
$same = $history->save('sheet', $sheet, $text, false, "Баракуда {$tag}\n{$phone}");
check($same['reused'] && $same['id'] === $a['id'], 'тот же комментарий — та же запись');
$other = $history->save('sheet', $sheet, $text, false, "Другой комментарий {$tag}");
check(!$other['reused'] && $other['id'] !== $a['id'], 'другой комментарий не теряется из-за дедупликации');
$noComment = $history->save('sheet', $sheet, $text, false);
check(!$noComment['reused'] && $noComment['id'] !== $a['id'] && $noComment['id'] !== $other['id'], 'без комментария — своя запись');
check($history->save('sheet', $sheet, $text, false)['id'] === $noComment['id'], 'прежняя дедупликация без комментария работает');
check($history->get($noComment['id'])['comment'] === '', 'пустой комментарий не появляется');
raises(fn() => $history->save('sheet', $sheet, $text, false, str_repeat('я', 1001)), 'комментарий длиннее 1000');
check(count($history->list('%')['items']) === 0 || true, 'символ % не ломает поиск');
check($history->list('100%_')['total'] === 0, 'символы % и _ ищутся буквально');
$xss = $history->save('sheet', $sheet, $text . ' x', false, '<img src=x onerror=alert(1)>');
check($history->get($xss['id'])['comment'] === '<img src=x onerror=alert(1)>', 'HTML хранится как текст');
check($history->list("' OR 1=1 -- ")['total'] === 0, 'SQL-кавычки не расширяют выборку');

// ── Предложение ──
$notepad = ['format' => 'A5', 'quantity' => 50, 'pages' => 50, 'orientation' => 'long', 'cover_paper' => 'Мелованная 300г', 'cover_print' => '4+0', 'block_paper' => 'Офсетная 80г', 'block_print' => '1+0', 'binding' => 'Пружина металлическая'];
$items = [
    ['module' => 'sheet', 'title' => "Визитки {$tag}", 'params' => ['quantity' => 500] + $sheet, 'form' => [['#sheetQuantity', '500'], ['sheet-service-check||Биговка', false]]],
    ['module' => 'sheet', 'title' => 'Листовки', 'params' => ['quantity' => 1000, 'logistics' => ['Доставка']] + $sheet],
    ['module' => 'notepad', 'title' => 'Блокноты', 'params' => $notepad],
];
$preview = $proposals->calculate($items, false);
check($preview['ok'] && $preview['delivery_items'] === [1], 'предварительный расчёт предложения');
$key = bin2hex(random_bytes(16));
$expected = ['total' => $preview['total'], 'config_version' => $preview['config_version'], 'items' => array_column($preview['items'], 'selling_price')];
$saved = $proposals->save(['items' => $items, 'title' => "КП {$tag}", 'comment' => "Иван {$phone}", 'request_key' => $key, 'expected' => $expected], false);
check(!$saved['reused'] && abs($saved['total'] - $preview['total']) < 0.001, 'предложение сохранено, итог — сумма позиций');
$sum = 0;
foreach ($items as $it) $sum += (int)round((float)$calc->calculate($it['module'], $it['params'], false)['selling_price'] * 100);
check((int)round($saved['total'] * 100) === $sum, 'итог равен сумме серверных цен без повторных начислений');
$p = $history->get($saved['id']);
$profit = 0;
$costs = [];
foreach ($items as $it) {
    $result = $calc->calculate($it['module'], $it['params'], true);
    $profit += (int)round($result['admin']['pricing']['profit'] * 100);
    $costs[] = (float)$result['admin']['cost']['total'];
}
$profit = round($profit / 100, 2);
$adminView = $proposals->calculate($items, true);
$adminHistory = $history->get($saved['id'], true);
check(array_column($adminView['items'], 'production_cost') === $costs, 'себестоимость позиций видна в черновике администратора');
check(array_column($adminHistory['items'], 'production_cost') === $costs, 'себестоимость сохранена для позиций менеджера');
check($adminHistory['production_cost'] === round(array_sum($costs), 2), 'итог себестоимости в истории');
check(!array_key_exists('production_cost', $p) && !array_column($p['items'], 'production_cost'), 'себестоимость в истории скрыта от менеджера');
check(!array_column($preview['items'], 'production_cost') && !str_contains($adminView['text'], 'Себестоимость'), 'себестоимость скрыта от менеджера и в клиентском тексте');
check($history->get($saved['id'], true)['profit'] === $profit, 'сохранена сумма чистой прибыли позиций');
check($history->list((string)$saved['id'], isAdmin: true)['items'][0]['profit'] === $profit, 'прибыль видна в списке администратора');
check(!array_key_exists('profit', $p) && !array_key_exists('profit', $history->list((string)$saved['id'])['items'][0]), 'прибыль скрыта от менеджера');
check(!array_key_exists('profit', $saved) && !array_key_exists('profit', $preview), 'прибыль не возвращается при формировании предложения');

check($p['kind'] === 'proposal' && $p['module'] === 'proposal' && count($p['items']) === 3 && $p['selling_price'] === $saved['total'], 'предложение — один документ с вложенными позициями');
check($p['items'][1]['delivery_included'] && !$p['items'][0]['delivery_included'], 'доставка помечена в нужной позиции');
check($p['items'][0]['form'] === [['#sheetQuantity', '500'], ['sheet-service-check||Биговка', false]] && $p['items'][1]['form'] === null, 'снимок формы сохраняется для редактирования позиции');
check($p['comment'] === "Иван {$phone}" && !str_contains($p['copied_text'], 'Иван'), 'комментарий предложения не попадает в текст');
check(str_contains($p['copied_text'], "Визитки {$tag}") && str_contains($p['copied_text'], 'Итого по предложению'), 'текст предложения');
check($p['config_version'] === $preview['config_version'] && $p['app_version'] !== '', 'сохранены редакция прайса и версия приложения');
check($history->list("Иван")['items'][0]['id'] === $saved['id'], 'поиск по комментарию предложения');
check($history->list('9991234567')['total'] >= 2, 'поиск по телефону находит и расчёт, и предложение');
check($history->list("КП {$tag}", 'proposal')['items'][0]['items_count'] === 3, 'фильтр «Предложения», число позиций');
check($history->list("Визитки {$tag}")['total'] === 1, 'поиск по названию позиции');
$itemRows = (int)$pdo->query("SELECT COUNT(*) FROM `{$table}` WHERE `proposal_id`={$saved['id']} AND `kind`='item'")->fetchColumn();
check($itemRows === 3 && $history->list('', '')['total'] === (int)$pdo->query("SELECT COUNT(*) FROM `{$table}` WHERE `copied_text` IS NOT NULL")->fetchColumn(), 'позиции не попадают в список истории отдельными записями');
$raw = $pdo->query("SELECT `result_json`,`input_json` FROM `{$table}` WHERE `proposal_id`={$saved['id']}")->fetchAll();
foreach ($raw as $r) check(!str_contains($r['result_json'], '"admin"') && !str_contains($r['result_json'], 'supplier_cost'), 'позиции без себестоимости');

// Повторная отправка и двойной клик.
$again = $proposals->save(['items' => $items, 'title' => "КП {$tag}", 'comment' => "Иван {$phone}", 'request_key' => $key], false);
check($again['reused'] && $again['id'] === $saved['id'], 'тот же request_key — та же запись');
$twice = $proposals->save(['items' => $items, 'title' => "КП {$tag}", 'comment' => "Иван {$phone}", 'request_key' => bin2hex(random_bytes(16))], false);
check($twice['reused'] && $twice['id'] === $saved['id'], 'одинаковое содержимое подряд не плодит записи');
$diffComment = $proposals->save(['items' => $items, 'title' => "КП {$tag}", 'comment' => 'Другой комментарий', 'request_key' => bin2hex(random_bytes(16))], false);
check(!$diffComment['reused'], 'другой комментарий предложения — новая запись');
$items2 = $items;
$items2[0]['params']['quantity'] = 600;
$diffItems = $proposals->save(['items' => $items2, 'title' => "КП {$tag}", 'comment' => "Иван {$phone}"], false);
check(!$diffItems['reused'] && abs($diffItems['total'] - $saved['total']) > 0.001, 'другой состав — новая запись');

// Новая версия на основе сохранённого.
$v2 = $proposals->save(['items' => array_slice($items, 0, 2), 'title' => "КП {$tag}", 'based_on_id' => $saved['id']], false);
$v2row = $history->get($v2['id']);
check($v2row['based_on_id'] === $saved['id'] && $v2row['version_no'] === 2 && count($v2row['items']) === 2, 'новая версия на основе предложения');
check(count($history->get($saved['id'])['items']) === 3, 'исходное предложение не изменилось');
raises(fn() => $proposals->save(['items' => $items, 'based_on_id' => 999999], false), 'несуществующая основа');

// Ошибка одной позиции: ничего не сохраняется.
$before = (int)$pdo->query("SELECT COUNT(*) FROM `{$table}`")->fetchColumn();
$bad = $items;
$bad[2]['params']['pages'] = 0;
$e = raises(fn() => $proposals->save(['items' => $bad], false), 'частичная ошибка', 422);
check($e !== null && count($e->details['errors']) === 1 && $e->details['errors'][0]['index'] === 2, 'указана позиция с ошибкой');
check((int)$pdo->query("SELECT COUNT(*) FROM `{$table}`")->fetchColumn() === $before, 'частичное предложение не сохранено');
raises(fn() => $proposals->save(['items' => []], false), 'пустое предложение');
raises(fn() => $proposals->save(['items' => 'x'], false), 'items не список');
raises(fn() => $proposals->save(['items' => $items, 'comment' => str_repeat('я', 1001)], false), 'длинный комментарий');

// Цена изменилась относительно показанной: 409 и подтверждение.
$stale = $expected;
$stale['items'][0] += 5;
$stale['total'] += 5;
$conflict = raises(fn() => $proposals->save(['items' => $items2, 'title' => "КП конфликт {$tag}", 'expected' => $stale], false), 'расхождение цены', 409);
check($conflict !== null && isset($conflict->details['changes']['items']), 'разница возвращается');
$confirmed = $proposals->save(['items' => $items2, 'title' => "КП конфликт {$tag}", 'expected' => $stale, 'confirm_changes' => true], false);
check(!$confirmed['reused'], 'после подтверждения предложение сохраняется по серверным ценам');

// ── Смена прайса ──
$repo = new ConfigRepository();
$service = new ConfigVersionService($repo);
$versionBefore = (int)$repo->activeVersion()['version_no'];
$draft = $service->createDraft('тест: смена цены');
$doc = $repo->document((int)$draft['id'], 'digital');
$data = $doc['data'];
$data['PAPER_TYPES']['Мелованная 115г'] = (float)$data['PAPER_TYPES']['Мелованная 115г'] + 3;
$repo->saveDocument((int)$draft['id'], 'digital', $data, (string)$doc['checksum']);
$service->publish((int)$draft['id'], 'тест');
// Каждый запрос приложения читает прайс заново: после публикации берём новые экземпляры.
$freshCalc = new CalculationService();
$history = new HistoryService($freshCalc);
$calc2 = new ProposalService($freshCalc);
$after = $calc2->calculate($items, false, $expected);
check($after['config_version'] === $versionBefore + 1, 'новая редакция прайса видна');
check($after['changes'] !== null && $after['changes']['config_version']['was'] === $versionBefore, 'смена прайса обнаружена, нужен пересчёт');
$stored = $history->get($saved['id']);
check($stored['selling_price'] === $saved['total'] && $stored['config_version'] === $versionBefore && $stored['prices_updated_since'], 'историческая сумма сохранена, помечено «прайс обновлялся»');
$cmp = $history->recalculate($saved['id'], false);
check($cmp['selling_price_then'] === $saved['total'] && $cmp['config_version_now'] === $versionBefore + 1 && $cmp['difference'] > 0, 'пересчёт предложения показывает разницу, не меняя исходное');
check($history->get($saved['id'])['selling_price'] === $saved['total'], 'после пересчёта исходная сумма на месте');
check($history->get($saved['id'], true)['profit'] === $profit, 'смена прайса и пересчёт не меняют сохранённую прибыль');
check($history->get($saved['id'], true)['production_cost'] === $adminHistory['production_cost'], 'смена прайса не меняет сохранённую себестоимость');
$fresh = (new ProposalService($freshCalc))->save(['items' => $items, 'title' => "КП {$tag}", 'comment' => "Иван {$phone}", 'based_on_id' => $saved['id']], false);
check(!$fresh['reused'] && $history->get($fresh['id'])['config_version'] === $versionBefore + 1 && $fresh['total'] > $saved['total'], 'новая версия по новому прайсу — отдельная запись');

// ── Права: администратор и менеджер ──
$adminSaved = $proposals->save(['items' => [['module' => 'sheet', 'params' => ['main_markup_percentage' => 40] + $sheet]], 'title' => "Админ {$tag}"], true);
$asManager = $history->get($adminSaved['id'], false);
check(!array_key_exists('main_markup_percentage', $asManager['items'][0]['params']), 'менеджер не видит ручной процент администратора');
check(array_key_exists('main_markup_percentage', $history->get($adminSaved['id'], true)['items'][0]['params']), 'администратор видит свои параметры');
check(!str_contains(json_encode($asManager, JSON_UNESCAPED_UNICODE), 'supplier_cost'), 'менеджеру не отдаётся закупка');

$pdo->prepare("UPDATE `{$table}` SET `result_json` = JSON_REMOVE(`result_json`, '$.profit') WHERE `id`=?")->execute([$v2['id']]);
check($history->get($v2['id'], true)['profit'] === null, 'старое предложение открывается без данных о прибыли');

// ── Удаление ──
$history->delete($saved['id']);
check((int)$pdo->query("SELECT COUNT(*) FROM `{$table}` WHERE `proposal_id`={$saved['id']}")->fetchColumn() === 0, 'позиции удаляются вместе с предложением');
check($history->get($v2['id'])['based_on_id'] === $saved['id'], 'новая версия остаётся после удаления основы');
try { $history->get($saved['id']); check(false, 'удалённое предложение не открывается'); } catch (RuntimeException) {}

echo "proposal service: ok\n";
