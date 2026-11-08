<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::autoload();

use CalcV2\Calculation\Digital\ProductionTimes;

$items = [['name'=>'Биговка']];
foreach (['sheet','notepad','brochure'] as $module) {
    foreach ([100=>[3,4], 101=>[4,5], 201=>[5,6]] as $quantity=>$range) {
        $time = ProductionTimes::calculate([], $module, $quantity, $items);
        if ([$time['min_days'],$time['max_days']] !== $range) throw new RuntimeException('Старые правила изменились.');
    }
}
$config = ['PRODUCTION_TIMES'=>['calendar'=>['lamination'=>[5,8]]]];
$time = ProductionTimes::calculate($config, 'calendar', 20, [['lamination'=>'Глянец']]);
if ([$time['min_days'],$time['max_days']] !== [5,8]) throw new RuntimeException('Настройка календаря не применена.');
try {
    ProductionTimes::rules(['PRODUCTION_TIMES'=>['calendar'=>['base'=>[6,3]]]]);
} catch (RuntimeException $expected) {
    echo "Production times OK\n";
    return;
}
throw new RuntimeException('Перевёрнутый диапазон должен быть отклонён.');
