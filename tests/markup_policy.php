<?php
declare(strict_types=1);

require_once __DIR__.'/../app/Calculation/MarkupPolicy.php';
require_once __DIR__.'/../app/Calculation/Digital/SheetCalculator.php';
require_once __DIR__.'/../app/Calculation/Digital/BrochureCalculator.php';
require_once __DIR__.'/../app/Configuration/WideformatValidator.php';
require_once __DIR__.'/../app/Calculation/Wideformat/WideformatCore.php';
require_once __DIR__.'/../app/Calculation/Wideformat/FilmCalculator.php';

use CalcV2\Calculation\MarkupPolicy;
use CalcV2\Calculation\Digital\SheetOptions;
use CalcV2\Configuration\WideformatValidator;
use CalcV2\Calculation\Wideformat\WideformatCore;

function rejects(callable $action, string $message = ''): void {
    try { $action(); } catch (RuntimeException $e) {
        if ($message !== '' && !str_contains($e->getMessage(), $message)) throw $e;
        return;
    }
    throw new RuntimeException('Invalid markup was accepted');
}
$d=json_decode(file_get_contents(__DIR__.'/../database/seeds/digital.json'),true,512,JSON_THROW_ON_ERROR);
$w=json_decode(file_get_contents(__DIR__.'/../database/seeds/wideformat.json'),true,512,JSON_THROW_ON_ERROR);
require_once __DIR__.'/../app/Calculation/SystemSettings.php';
$d=\CalcV2\Calculation\SystemSettings::apply('sheet',$d,\CalcV2\Calculation\SystemSettings::seed());
$w=\CalcV2\Calculation\SystemSettings::apply('film',$w,\CalcV2\Calculation\SystemSettings::seed());
SheetOptions::validate(SheetOptions::normalize($d));
WideformatValidator::validate($w);
foreach ([[], [['max'=>null,'markup'=>.5],['max'=>100,'markup'=>.3]],
    [['max'=>100,'markup'=>.5],['max'=>100,'markup'=>.3],['max'=>null,'markup'=>.2]],
    [['max'=>-1,'markup'=>.5],['max'=>null,'markup'=>.2]],
    [['max'=>100,'markup'=>.5]], [['max'=>null,'markup'=>-1]],
    [['max'=>null,'markup'=>'bad']], [['max'=>null,'markup'=>INF]],
    [['markup'=>.5]], [['max'=>null]],
] as $tiers) {
    $badD=$d; $badD['MARKUP_THRESHOLDS']=$tiers;
    rejects(fn()=>SheetOptions::validate($badD));
    $badW=$w; $badW['calculation']['markup_thresholds']=$tiers;
    rejects(fn()=>WideformatValidator::validate($badW));
}
foreach ([['min'=>20,'max'=>10], ['max'=>'bad'], ['step'=>0], ['min'=>-1]] as $slider) {
    $badW=$w; $badW['calculation']['markup_slider']=$slider;
    rejects(fn()=>WideformatValidator::validate($badW));
}
assert(MarkupPolicy::manualPercent(null)===null);
assert(MarkupPolicy::manualPercent('')===null);
assert(MarkupPolicy::manualPercent('0')===0.0);
assert(MarkupPolicy::manualPercent(300)===300.0);
foreach ([-1,301,'bad',[],INF,NAN] as $value) rejects(fn()=>MarkupPolicy::manualPercent($value));
$core=new WideformatCore($w);
// Hand-calculated cumulative markup at each seed boundary.
foreach ([0=>0, 500=>495, 1000=>945, 3000=>2545, 5000=>3845, 8000=>5645, 10000=>6645, 10001=>6645.3] as $cost=>$expected) {
    $amount = MarkupPolicy::progressiveRate((float)$cost,$d['MARKUP_THRESHOLDS'])*$cost;
    assert(abs($amount-$expected)<0.000001);
    assert(abs($core->commercialPrice((float)$cost)['markup_amount']-$expected)<0.000001);
}
// Across every transition, both raw and rounded selling prices must not decrease.
foreach ([500,1000,3000,5000,8000,10000] as $boundary) {
    $previous=null;
    foreach ([-.01,0,.01,1,5,50] as $offset) {
        $current=$core->commercialPrice($boundary+$offset);
        if ($previous!==null) {
            assert($current['selling_price_raw']>$previous['selling_price_raw']);
            assert($current['selling_price']>=$previous['selling_price']);
        }
        $previous=$current;
    }
}
// Manual override applies one rate to the entire base, bypassing the brackets.
assert(abs($core->commercialPrice(10001,10)['markup_amount']-1000.1)<0.000001);
assert($core->commercialPrice(1000,150)['markup_percent']===150.0);
foreach ([-1,151,300,INF,NAN] as $value) rejects(fn()=>$core->commercialPrice(1000,$value));
$sheet=new CalcV2\Calculation\Digital\SheetCalculator($d);
$s=['format'=>'A4','quantity'=>100,'print_type'=>'4+0','paper_type'=>'Мелованная 115г','post_processing'=>[],'logistics'=>[]];
foreach ([-1,301,'bad',[]] as $value) rejects(fn()=>$sheet->calculate($s+['main_markup_percentage'=>$value],true),'Наценка:');
assert($sheet->calculate($s+['main_markup_percentage'=>'bad'],false)===$sheet->calculate($s,false));
$brochure=new CalcV2\Calculation\Digital\BrochureCalculator($d);
$b=['format'=>'A5','quantity'=>10,'block_pages'=>12,'binding_side'=>'long','binding'=>'Скоба (брошюровка)','block_paper'=>'Мелованная 115г','block_print'=>'4+4','block_lamination'=>'','has_cover'=>false,'post_processing'=>[],'logistics'=>[]];
rejects(fn()=>$brochure->calculate($b+['main_markup_percentage'=>301],true),'Наценка:');
assert($brochure->calculate($b+['main_markup_percentage'=>''],true)===$brochure->calculate($b,true));
$film=new CalcV2\Calculation\Wideformat\FilmCalculator($w);
$f=['material_id'=>'plenka_white','quality_id'=>'interior','width_mm'=>1000,'height_mm'=>1000,'quantity'=>1];
assert($film->calculate($f,true)['selling_price']>0);
foreach (['bad',200,[]] as $value) rejects(fn()=>$film->calculate($f+['main_markup_percentage'=>$value],true),'Наценка:');
assert($film->calculate($f+['main_markup_percentage'=>'bad'],false)===$film->calculate($f,false));
echo "Markup policy validation and manual overrides OK\n";
