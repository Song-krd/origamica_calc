<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Calculation/Digital/CalendarCalculator.php';
use CalcV2\Calculation\Digital\CalendarCalculator;
require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config = json_decode((string)file_get_contents(dirname(__DIR__) . '/database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('sheet', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
$calc = new CalendarCalculator($config);
function same(float $a,float $b,string $label): void { if (abs($a-$b)>0.011) { fwrite(STDERR,"FAIL {$label}: {$a} != {$b}\n"); exit(1);} echo "OK {$label}: {$a}\n"; }

$q = $calc->calculate([
  'product_type'=>'mini-quarterly-3-blocks','quantity'=>50,
  'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
  'panels'=>[
    ['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>''],
    ['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>''],
    ['mode'=>'ad','paper'=>'Мелованная 300г','print'=>'4+0','lamination'=>''],
  ],
  'block_type'=>'standard','block_stock'=>50,'block_pricing_mode'=>'usage','block_paper'=>'Мелованная 115г','block_background'=>'white','hanger_type'=>'eyelet',
  'assembly_enabled'=>true,'logistics'=>[]
], true);
same($q['admin']['cost']['printed_production'],4000,'quarterly printed production');
same($q['admin']['cost']['total'],10250,'quarterly total cost');
same($q['admin']['pricing']['main_markup'],3055.25,'quarterly main markup');
same($q['admin']['pricing']['standard_blocks_markup'],1625,'quarterly blocks markup');
same($q['admin']['pricing']['components_markup'],1250,'quarterly components markup');
same($q['admin']['pricing']['assembly_charge'],1537.5,'quarterly assembly');
same($q['selling_price'],17550,'quarterly selling');

$m = $calc->calculate([
  'product_type'=>'mini-3-in-1','quantity'=>50,
  'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
  'backing_mode'=>'ad','backing_paper'=>'Мелованная 300г','backing_print'=>'4+0','backing_lamination'=>'',
  'block_type'=>'individual','block_stock'=>0,'block_pricing_mode'=>'usage','block_paper'=>'Мелованная 150г','cursor_enabled'=>true,
  'assembly_enabled'=>true,'logistics'=>[]
], true);
same($m['admin']['cost']['printed_production'],17625,'mini3 printed production');
same($m['admin']['cost']['total'],19125,'mini3 total cost');
same($m['admin']['pricing']['assembly_charge'],2868.75,'mini3 assembly');
// 19125 cost + 8932.50 progressive markup + 500 component markup + 2868.75 assembly.
same($m['selling_price'],31450,'mini3 selling');

$f = $calc->calculate([
  'product_type'=>'flip-a3-rigel','quantity'=>50,'block_paper'=>'Мелованная 150г','has_cover'=>false,'cover_paper'=>'','cover_lamination'=>'','assembly_enabled'=>true,'logistics'=>[]
], true);
same($f['admin']['cost']['printed_production'],27000,'flip printed production');
same($f['admin']['cost']['total'],28500,'flip total cost');
same($f['admin']['pricing']['assembly_charge'],4275,'flip assembly');
// 28500 cost + 11745 progressive markup + 375 component markup + 4275 assembly.
same($f['selling_price'],44900,'flip selling');

// Manager response must not contain the admin financial block.
$manager = $calc->calculate([
  'product_type'=>'mini-quarterly-3-blocks','quantity'=>10,
  'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
  'panels'=>array_fill(0,3,['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>'']),
  'block_type'=>'standard','block_stock'=>0,'block_pricing_mode'=>'usage','block_paper'=>'Мелованная 115г','block_background'=>'white','hanger_type'=>'none',
  'assembly_enabled'=>false,'logistics'=>[]
], false);
if (isset($manager['admin'])) { fwrite(STDERR,"FAIL manager financial block exposed\n"); exit(1); }
if (($manager['selection']['assembly_enabled'] ?? false) !== true) { fwrite(STDERR,"FAIL manager could disable assembly\n"); exit(1); }
echo "OK manager security\n";

// Standard blocks: procurement mode A vs usage mode B.
$qa = $calc->calculate([
  'product_type'=>'mini-quarterly-3-blocks','quantity'=>20,
  'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
  'panels'=>array_fill(0,3,['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>'']),
  'block_type'=>'standard','block_stock'=>0,'block_pricing_mode'=>'purchase','hanger_type'=>'none',
  'assembly_enabled'=>true,'logistics'=>[]
], true);
$qb = $calc->calculate([
  'product_type'=>'mini-quarterly-3-blocks','quantity'=>20,
  'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
  'panels'=>array_fill(0,3,['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>'']),
  'block_type'=>'standard','block_stock'=>0,'block_pricing_mode'=>'usage','hanger_type'=>'none',
  'assembly_enabled'=>true,'logistics'=>[]
], true);
same((float)$qa['admin']['standard_blocks']['purchase_quantity'],50,'quarterly purchase mode purchase qty');
same((float)$qa['admin']['standard_blocks']['charged_quantity'],50,'quarterly purchase mode charged qty');
same((float)$qa['admin']['standard_blocks']['remaining_stock'],30,'quarterly purchase mode remaining stock');
same((float)$qa['admin']['standard_blocks']['base_cost'],3250,'quarterly purchase mode blocks cost');
same((float)$qb['admin']['standard_blocks']['charged_quantity'],20,'quarterly usage mode charged qty');
same((float)$qb['admin']['standard_blocks']['base_cost'],1300,'quarterly usage mode blocks cost');
same((float)$qa['admin']['pricing']['assembly_base'],(float)$qb['admin']['pricing']['assembly_base'],'assembly uses actual blocks, not purchased leftovers');

// Individual quarterly blocks: white background = 3 pages/SRA3; filled = 2 pages/SRA3.
foreach ([['white',12],['filled',18]] as [$background,$expectedSheets]) {
  $qi = $calc->calculate([
    'product_type'=>'mini-quarterly-3-blocks','quantity'=>1,
    'header_paper'=>'Мелованная 300г','header_print'=>'4+0','header_lamination'=>'',
    'panels'=>array_fill(0,3,['mode'=>'blank','paper'=>'Мелованная 300г','print'=>'0+0','lamination'=>'']),
    'block_type'=>'individual','block_paper'=>'Мелованная 115г','block_background'=>$background,'hanger_type'=>'none',
    'assembly_enabled'=>true,'logistics'=>[]
  ], true);
  $part = null;
  foreach ($qi['admin']['printed_parts'] as $candidate) if ($candidate['name']==='Индивидуальные календарные блоки') $part=$candidate;
  if (!$part) { fwrite(STDERR,"FAIL individual quarterly block part missing\n"); exit(1); }
  same((float)$part['sheets'],(float)$expectedSheets,"quarterly individual {$background} sheets");
}

// Flip A3: optional cover joins the same 4+0 print group; lamination applies to cover only.
$fc = $calc->calculate([
  'product_type'=>'flip-a3-rigel','quantity'=>10,'block_paper'=>'Мелованная 150г','has_cover'=>true,
  'cover_paper'=>'Мелованная 300г','cover_lamination'=>'Ламинация глянец (30 мкм)','assembly_enabled'=>true,'logistics'=>[]
], true);
if (count($fc['admin']['printed_parts']) !== 2) { fwrite(STDERR,"FAIL flip cover printed parts\n"); exit(1); }
same((float)$fc['admin']['printed_parts'][0]['print_group_sheets'],130,'flip cover grouped 4+0 sheets');
same((float)$fc['admin']['printed_parts'][1]['print_group_sheets'],130,'flip cover group applied to cover');
same((float)$fc['admin']['printed_parts'][1]['lamination_cost'],500,'flip cover lamination only');

// Manager meta/result must not expose finance-like keys.
function assertNoInternalKeys(mixed $value,string $path='root'): void {
  $forbidden=['cost','base_cost','unit_cost','markup','markup_rate','profit','tax','price_per_sheet','client_price'];
  if (!is_array($value)) return;
  foreach ($value as $key=>$child) {
    $k=strtolower((string)$key);
    if (in_array($k,$forbidden,true)) { fwrite(STDERR,"FAIL internal key exposed at {$path}.{$key}\n"); exit(1); }
    assertNoInternalKeys($child,$path.'.'.$key);
  }
}
assertNoInternalKeys($calc->meta(),'meta');
assertNoInternalKeys($manager,'manager');
echo "OK calendar manager/meta finance isolation\n";
