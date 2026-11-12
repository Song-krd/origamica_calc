<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::autoload();

use CalcV2\Calculation\Laser\LaserCalculator;

$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/laser.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('laser', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$laser = new LaserCalculator($config);

function laserAssertNear(float $actual, float $expected, string $label): void {
    if (abs($actual - $expected) > 0.01) throw new RuntimeException("{$label}: ожидалось {$expected}, получено {$actual}");
}
function laserAssert(bool $cond, string $label): void {
    if (!$cond) throw new RuntimeException($label);
}

// Бейдж 70×30, тонкий режим, среднее заполнение — калибровка под «6 минут машинного времени».
$badge = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'fine', 'fill_id' => 'medium',
    'width_mm' => 70, 'height_mm' => 30, 'quantity' => 1, 'frame' => false,
], true);
laserAssertNear((float)$badge['selling_price'], 500.0, 'Бейдж: цена');
laserAssertNear((float)$badge['admin']['dimensions']['machine_minutes'], 6.27, 'Бейдж: машинное время (с резом контура)');
laserAssertNear((float)$badge['admin']['dimensions']['full_minutes'], 10.27, 'Бейдж: полное время');
laserAssertNear((float)$badge['admin']['per_piece']['material'], 6.35, 'Бейдж: материал');
laserAssert((float)$badge['admin']['pricing']['labour_profit'] > 0, 'Бейдж: прибыль неположительна');

// Табличка А4, стандартный режим, среднее заполнение — калибровка под «50 минут».
$a4 = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium',
    'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => false,
], true);
// Рез контура (≈0,34 мин) входит всегда — цена переходит на следующий шаг 50 ₽.
laserAssertNear((float)$a4['selling_price'], 1850.0, 'А4: цена');
laserAssert((float)$a4['admin']['dimensions']['machine_minutes'] > 45 && (float)$a4['admin']['dimensions']['machine_minutes'] < 55, 'А4: машинное время вне ожидаемого диапазона');

// Минимальный заказ: мелкая лёгкая гравировка не опускается ниже минималки.
$tiny = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'light',
    'width_mm' => 70, 'height_mm' => 30, 'quantity' => 1, 'frame' => false,
], true);
laserAssertNear((float)$tiny['selling_price'], 400.0, 'Минимум заказа: цена');
laserAssert((bool)$tiny['admin']['pricing']['min_order_applied'] === true, 'Минимум заказа: флаг не выставлен');

// Рез контура входит в каждый расчёт, даже без рамки: периметр / скорость реза.
laserAssertNear((float)$a4['admin']['dimensions']['cut_minutes'], 101.4 / (float)$config['calculation']['cut_speed_cm_min'], 'А4: рез контура без рамки');
laserAssertNear(
    (float)$a4['admin']['dimensions']['machine_minutes'],
    (float)$a4['admin']['dimensions']['engrave_minutes'] + (float)$a4['admin']['dimensions']['overhead_minutes'] + (float)$a4['admin']['dimensions']['cut_minutes'],
    'А4: машинное время = гравировка + накладное + рез'
);

// Рамка: наценка на время растра (frame.engrave_markup_percent, seed 45 %).
$noFrame = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium',
    'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => false,
], true);
$frame = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium',
    'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => true,
], true);
laserAssert(
    (float)$frame['admin']['dimensions']['machine_minutes'] > (float)$noFrame['admin']['dimensions']['machine_minutes'],
    'Рамка не увеличила машинное время'
);
laserAssertNear((float)$frame['admin']['dimensions']['engrave_minutes'], (float)$noFrame['admin']['dimensions']['engrave_minutes'] * 1.45, 'Рамка: +45 % ко времени растра');
laserAssertNear((float)$frame['admin']['dimensions']['engrave_area_cm2'], (float)$noFrame['admin']['dimensions']['engrave_area_cm2'], 'Рамка не меняет площадь гравировки');
laserAssertNear((float)$frame['admin']['per_piece']['material'], (float)$noFrame['admin']['per_piece']['material'], 'Рамка не меняет материал');
laserAssert((float)$noFrame['selling_price'] === 1850.0 && (float)$frame['selling_price'] === 2400.0, 'А4: 1850 без рамки, 2400 с рамкой');
laserAssertNear((float)$frame['admin']['dimensions']['cut_minutes'], (float)$noFrame['admin']['dimensions']['cut_minutes'], 'Рамка не меняет рез контура');
$badgeFrame = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'fine', 'fill_id' => 'light',
    'width_mm' => 70, 'height_mm' => 30, 'quantity' => 1, 'frame' => true,
], true);
laserAssertNear((float)$badgeFrame['admin']['dimensions']['engrave_minutes'], 21.0 * 0.3 / 3.0 * 1.45, 'Бейдж с рамкой: растр × 1,45');
$noMarkup = $config; $noMarkup['frame']['engrave_markup_percent'] = 0;
$zero = (new LaserCalculator($noMarkup))->calculate(['material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium', 'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => true], true);
laserAssertNear((float)$zero['admin']['dimensions']['engrave_minutes'], (float)$noFrame['admin']['dimensions']['engrave_minutes'], 'Наценка 0 %: рамка не меняет растр');
$legacy = $config; unset($legacy['frame']['engrave_markup_percent']);
$old = (new LaserCalculator($legacy))->calculate(['material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium', 'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => true], true);
laserAssertNear((float)$old['admin']['dimensions']['engrave_minutes'], (float)$frame['admin']['dimensions']['engrave_minutes'], 'Прайс без ключа: наценка рамки 45 %');

// Время 1 см² режима: прайс со старым ключом rate_cm2_min (см²/мин) считается так же.
$legacyRate = $config;
$legacyRate['regimes'] = [
    ['id' => 'standard', 'label' => 'Стандарт', 'rate_cm2_min' => 8],
    ['id' => 'fine', 'label' => 'Мелкий / точный', 'rate_cm2_min' => 3],
];
$legacyCalc = (new LaserCalculator($legacyRate))->calculate(['material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium', 'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => false], true);
laserAssertNear((float)$legacyCalc['admin']['dimensions']['engrave_minutes'], (float)$a4['admin']['dimensions']['engrave_minutes'], 'Старый ключ rate_cm2_min: то же время гравировки');
laserAssertNear((float)$a4['admin']['dimensions']['engrave_minutes'], 623.7 * 0.6 * 0.125, 'А4: время = площадь гравировки × минут на 1 см²');

// Тираж: цена за штуку стабильна, итог = штука × тираж (округление сверху).
$run = $laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium',
    'width_mm' => 210, 'height_mm' => 297, 'quantity' => 10, 'frame' => false,
], true);
laserAssert((float)$run['selling_price'] > (float)$a4['selling_price'] * 9, 'Тираж: итог меньше ожидаемого');

// Налог вычитается из выручки, не прибавляется к цене клиента.
$taxRate = (float)$config['TAX_RATE'];
laserAssertNear((float)$a4['admin']['pricing']['tax'], (float)$a4['selling_price'] * $taxRate, 'Налог от выручки');
laserAssertNear(
    (float)$a4['admin']['pricing']['labour_profit'],
    (float)$a4['selling_price'] - (float)$a4['admin']['pricing']['tax'] - (float)$a4['admin']['cost']['total'],
    'Прибыль = цена − налог − себестоимость'
);

// Изоляция данных менеджера: никаких ставок и себестоимости в ответе и в meta.
$managerJson = json_encode($laser->calculate([
    'material_id' => 'plastic_silver', 'regime_id' => 'standard', 'fill_id' => 'medium',
    'width_mm' => 210, 'height_mm' => 297, 'quantity' => 1, 'frame' => false,
], false), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['"admin"', 'labour_profit', 'hourly_rate', 'base_fee', 'machine_cost', 'time_price', '"cost"', '"pricing"', '"tax"'] as $forbidden) {
    if (str_contains($managerJson, $forbidden)) throw new RuntimeException('Менеджерский ответ содержит внутреннее поле: ' . $forbidden);
}
laserAssert((float)json_decode($managerJson, true)['selling_price'] > 0, 'Менеджерская цена не рассчитана.');

$metaJson = json_encode($laser->meta(false), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
foreach (['coverage', 'rate_cm2_min', 'minutes_per_cm2','sheet_price', 'machine_hour_cost', 'hourly_rate'] as $forbidden) {
    if (str_contains($metaJson, $forbidden)) throw new RuntimeException('Менеджерская meta содержит внутреннее поле: ' . $forbidden);
}

// Валидация входа.
$rejected = false;
try { $laser->calculate(['material_id' => 'nope', 'regime_id' => 'standard', 'fill_id' => 'medium', 'width_mm' => 70, 'height_mm' => 30, 'quantity' => 1], true); }
catch (\RuntimeException) { $rejected = true; }
laserAssert($rejected, 'Неизвестный материал не отклонён.');

echo "laser_engine: OK\n";
