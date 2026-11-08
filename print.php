<?php
declare(strict_types=1);

// Печатная форма сохранённого предложения: A4-документ для клиента. PDF получается
// штатной печатью браузера («Сохранить как PDF»), без серверных библиотек.
// Данные — только из истории: цены те, что сохранены, себестоимость сюда не попадает.
// Права те же, что у истории: менеджер открывает только свои предложения.
use CalcV2\Bootstrap;
use CalcV2\Calculation\HistoryService;
use CalcV2\Calculation\ProposalService;
use CalcV2\Security\AdminAccess;
use CalcV2\Security\AppAccess;
use CalcV2\SystemService;

require_once __DIR__ . '/app/Bootstrap.php';
Bootstrap::boot(true);

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Content-Type: text/html; charset=utf-8');

function h(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function money(float $value): string
{
    return number_format($value, 2, ',', "\u{00A0}") . "\u{00A0}₽";
}

function qty(int $value): string
{
    return number_format($value, 0, '', "\u{00A0}") . "\u{00A0}шт.";
}

function printError(int $status, string $title, string $text): never
{
    http_response_code($status);
    echo '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . h($title) . '</title>'
        . '<style>body{margin:0;display:grid;place-items:center;min-height:100vh;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2937;background:#f3f4f6}'
        . 'main{max-width:420px;padding:28px;border-radius:12px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.08)}h1{margin:0 0 8px;font-size:18px}p{margin:0;color:#6b7280}</style></head>'
        . '<body><main><h1>' . h($title) . '</h1><p>' . h($text) . '</p></main></body></html>';
    exit;
}

if (!AppAccess::isAllowed()) {
    header('Location: index.php');
    exit;
}

$id = (int)($_GET['id'] ?? 0);
try {
    $item = $id > 0 ? (new HistoryService())->get($id, AdminAccess::isAdmin()) : null;
} catch (RuntimeException) {
    $item = null;
}
if ($item === null || ($item['kind'] ?? '') !== 'proposal') {
    printError(404, 'Предложение не найдено', 'Печатная форма есть только у сохранённых предложений. Сохраните предложение в историю и откройте его снова.');
}

$settings = (new SystemService())->printSettings();
$company = $settings['company'];
$details = $settings['details'];
$footer = $settings['footer'];
$logo = preg_match('#^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$#', $settings['logo']) ? $settings['logo'] : '';

$number = (int)$item['id'];
$date = ($ts = strtotime((string)$item['created_at'])) !== false ? date('d.m.Y', $ts) : '';
$title = trim((string)$item['title']);
$customTitle = $title !== '' && $title !== ProposalService::DEFAULT_TITLE ? $title : '';
$items = (array)($item['items'] ?? []);
$total = (float)($item['selling_price'] ?? 0);
$author = trim((string)($item['author'] ?? ''));
$autoPrint = ($_GET['print'] ?? '') === '1';
$isAdmin = AdminAccess::isAdmin();
$docTitle = 'Коммерческое предложение № ' . $number . ($company !== '' ? ' — ' . $company : '');
?>
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title><?= h($docTitle) ?></title>
<style>
  @page { size: A4; margin: 14mm 12mm 14mm 14mm; }
  :root { --ink: #111827; --muted: #4b5563; --soft: #6b7280; --line: #d1d5db; --wash: #f3f4f6; --accent: #1d4ed8; }
  * { box-sizing: border-box; }
  html { background: #e5e7eb; }
  body { margin: 0; color: var(--ink); font: 13px/1.45 "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .toolbar { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 16px; background: #fff; border-bottom: 1px solid var(--line); }
  .toolbar p { flex: 1 1 260px; margin: 0; color: var(--muted); font-size: 13px; }
  .toolbar button { min-height: 40px; padding: 0 16px; border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
  .toolbar button.primary { border-color: var(--accent); background: var(--accent); color: #fff; }
  .toolbar button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .notice { max-width: 210mm; margin: 12px auto 0; padding: 10px 14px; border-radius: 8px; background: #fef3c7; color: #78350f; font-size: 13px; }
  .sheet { width: 210mm; min-height: 297mm; margin: 16px auto 32px; padding: 14mm 12mm 14mm 14mm; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.12); }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 14px; border-bottom: 2px solid var(--ink); }
  .brand { display: flex; align-items: flex-start; gap: 14px; min-width: 0; }
  .brand img { display: block; max-width: 46mm; max-height: 20mm; object-fit: contain; }
  .company { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.3; }
  .details { margin: 4px 0 0; color: var(--muted); font-size: 11.5px; line-height: 1.45; white-space: pre-line; overflow-wrap: anywhere; }
  .meta { flex: none; text-align: right; color: var(--muted); font-size: 12px; line-height: 1.5; }
  .meta strong { display: block; color: var(--ink); font-size: 13px; }
  h1 { margin: 22px 0 4px; font-size: 21px; line-height: 1.25; letter-spacing: -.01em; }
  .subtitle { margin: 0 0 16px; color: var(--muted); font-size: 14px; }
  table { width: 100%; margin-top: 16px; border-collapse: collapse; }
  th, td { padding: 8px 8px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
  thead th { border-bottom: 1.5px solid var(--ink); color: var(--muted); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .03em; }
  tbody tr { break-inside: avoid; page-break-inside: avoid; }
  .n { width: 7mm; color: var(--soft); }
  .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .name { font-weight: 600; }
  .desc { margin: 3px 0 0; padding: 0; list-style: none; color: var(--muted); font-size: 11.5px; line-height: 1.4; }
  .desc li { overflow-wrap: anywhere; }
  .facts { margin: 4px 0 0; color: var(--ink); font-size: 11.5px; }
  .facts span + span::before { content: " · "; color: var(--soft); }
  tfoot td { border-bottom: 0; padding-top: 12px; font-size: 15px; font-weight: 700; }
  tfoot .label { text-align: right; }
  .remark { margin: 4px 0 0; color: var(--muted); font-size: 11.5px; }
  .footer-text { margin: 22px 0 0; padding: 12px 14px; border-radius: 6px; background: var(--wash); font-size: 12px; white-space: pre-line; overflow-wrap: anywhere; break-inside: avoid; }
  .sign { display: flex; justify-content: space-between; gap: 24px; margin-top: 28px; color: var(--muted); font-size: 12px; break-inside: avoid; }
  .sign strong { color: var(--ink); }
  @media screen and (max-width: 820px) {
    .sheet { width: auto; min-height: 0; margin: 0; padding: 16px; box-shadow: none; }
    .head { flex-direction: column; gap: 12px; }
    .meta { text-align: left; }
    .notice { margin: 12px 16px 0; }
  }
  @media print {
    html { background: #fff; }
    .toolbar, .notice { display: none !important; }
    .sheet { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; }
  }
</style>
</head>
<body>
<div class="toolbar">
  <button type="button" class="primary" id="printButton">Печать / сохранить в PDF</button>
  <button type="button" id="closeButton">Закрыть</button>
  <p>Для PDF в окне печати выберите «Сохранить как PDF». Цены — из сохранённого предложения <?= h(HistoryService::number($number)) ?>.</p>
</div>
<?php if ($company === '' && $details === ''): ?>
<div class="notice"><?= $isAdmin
    ? 'Реквизиты организации не заполнены: укажите их в «Система → Оформление → Печатная форма предложения».'
    : 'Реквизиты организации не заполнены — попросите администратора указать их в настройках системы.' ?></div>
<?php endif; ?>
<article class="sheet">
  <header class="head">
    <div class="brand">
      <?php if ($logo !== ''): ?><img src="<?= h($logo) ?>" alt="<?= h($company !== '' ? $company : 'Логотип') ?>"><?php endif; ?>
      <div>
        <?php if ($company !== ''): ?><p class="company"><?= h($company) ?></p><?php endif; ?>
        <?php if ($details !== ''): ?><p class="details"><?= h($details) ?></p><?php endif; ?>
      </div>
    </div>
    <div class="meta">
      <strong><?= h(HistoryService::number($number)) ?></strong>
      <?php if ($date !== ''): ?>от <?= h($date) ?><?php endif; ?>
    </div>
  </header>

  <h1>Коммерческое предложение</h1>
  <?php if ($customTitle !== ''): ?><p class="subtitle"><?= h($customTitle) ?></p><?php endif; ?>

  <table>
    <thead>
      <tr><th class="n">№</th><th>Наименование</th><th class="num">Кол-во</th><th class="num">Цена за шт.</th><th class="num">Сумма</th></tr>
    </thead>
    <tbody>
    <?php foreach ($items as $index => $row):
        $rowTitle = (string)($row['title'] ?? '');
        // «Формат: A4» не повторяем, если формат уже есть в названии позиции.
        $description = array_values(array_filter(array_map('trim', explode('; ', (string)($row['description'] ?? ''))),
            static fn(string $line): bool => $line !== '' && !(str_starts_with($line, 'Формат: ') && str_contains($rowTitle, mb_substr($line, 8)))));
        $facts = [];
        if (($row['production_time'] ?? '') !== '') $facts[] = 'Срок изготовления: ' . (string)$row['production_time'];
        if (!empty($row['calculation_quantity']) && (int)$row['calculation_quantity'] !== (int)($row['quantity'] ?? 0)) $facts[] = 'Рассчитано на ' . qty((int)$row['calculation_quantity']) . ' по производственной кратности';
        if (!empty($row['delivery_included'])) $facts[] = 'Доставка включена в стоимость';
    ?>
      <tr>
        <td class="n"><?= $index + 1 ?></td>
        <td>
          <div class="name"><?= h($rowTitle) ?></div>
          <?php if ($description): ?><ul class="desc"><?php foreach ($description as $line): ?><li><?= h($line) ?></li><?php endforeach; ?></ul><?php endif; ?>
          <?php if ($facts): ?><p class="facts"><?php foreach ($facts as $fact): ?><span><?= h($fact) ?></span><?php endforeach; ?></p><?php endif; ?>
        </td>
        <td class="num"><?= $row['quantity'] !== null ? h(qty((int)$row['quantity'])) : '—' ?></td>
        <td class="num"><?= $row['unit_price'] !== null ? h(money((float)$row['unit_price'])) : '—' ?></td>
        <td class="num"><?= $row['selling_price'] !== null ? h(money((float)$row['selling_price'])) : '—' ?></td>
      </tr>
    <?php endforeach; ?>
    </tbody>
    <tfoot>
      <tr><td></td><td class="label" colspan="3">Итого</td><td class="num"><?= h(money($total)) ?></td></tr>
    </tfoot>
  </table>
  <p class="remark">Всего наименований <?= count($items) ?>, на сумму <?= h(money($total)) ?>.</p>

  <?php if ($footer !== ''): ?><div class="footer-text"><?= h($footer) ?></div><?php endif; ?>

  <?php if ($author !== ''): ?><div class="sign"><span>Менеджер: <strong><?= h($author) ?></strong></span></div><?php endif; ?>
</article>
<script>
  document.getElementById('printButton').addEventListener('click', () => window.print());
  document.getElementById('closeButton').addEventListener('click', () => { window.close(); if (!window.closed) history.back(); });
  <?php if ($autoPrint): ?>window.addEventListener('load', () => window.setTimeout(() => window.print(), 300));<?php endif; ?>
</script>
</body>
</html>
