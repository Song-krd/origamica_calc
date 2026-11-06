<?php
declare(strict_types=1);
require_once dirname(__DIR__).'/app/Configuration/WideformatValidator.php';
require_once dirname(__DIR__).'/app/Calculation/Wideformat/WideformatCore.php';
require_once dirname(__DIR__).'/app/Calculation/Wideformat/StickerCalculator.php';
use CalcV2\Configuration\WideformatValidator;
use CalcV2\Calculation\Wideformat\StickerCalculator;
require_once dirname(__DIR__) . '/app/Calculation/SystemSettings.php';
$config=json_decode(file_get_contents(dirname(__DIR__).'/database/seeds/wideformat.json'),true,512,JSON_THROW_ON_ERROR);
$config = \CalcV2\Calculation\SystemSettings::apply('film', $config, \CalcV2\Calculation\SystemSettings::seed()); // единый налог и доп. услуги
WideformatValidator::validate($config);
$config['suppliers']['custom_supplier']=['name'=>'Custom','enabled'=>true,'priority'=>1,'margin_percent'=>0,'default_lead_time_days'=>7];
$material=$config['modules']['stickers']['materials']['sticker_white'];
$material['name']='Custom sticker';
$material['offers'][0]['supplier_id']='custom_supplier';
$material['offers'][0]['code']='custom_offer';
$material['offers'][0]['print']['price_m2']=['eco'=>500];
$material['offers'][0]['print']['lead_time_days']=null;
$config['modules']['stickers']['materials']['custom_material']=$material;
WideformatValidator::validate($config);
$engine=new StickerCalculator($config);
$params=['material_id'=>'custom_material','quality_id'=>'eco','print_area_m2'=>1,'sticker_width_mm'=>50,'sticker_height_mm'=>50];
$result=$engine->calculate($params,true);
assert($result['admin']['supplier']['id']==='custom_supplier');
assert((float)$result['lead_time_days']===7.0);
assert((float)$result['admin']['costs']['supplier_cost']===500.0);
assert(!isset($engine->calculate($params,false)['admin']));
assert(in_array('custom_material',array_column($engine->meta()['materials'],'id'),true));
$config['suppliers']['custom_supplier']['enabled']=false;
assert(!in_array('custom_material',array_column((new StickerCalculator($config))->meta()['materials'],'id'),true));
$config['suppliers']['custom_supplier']['enabled']=true;
foreach (['missing-supplier','negative-price','invalid-width','duplicate-code','invalid-lamination'] as $case) {
    $bad=$config;
    $offer=&$bad['modules']['stickers']['materials']['custom_material']['offers'][0];
    if ($case==='missing-supplier') $offer['supplier_id']='missing';
    if ($case==='negative-price') $offer['print']['price_m2']['eco']=-5;
    if ($case==='invalid-width') $offer['tech']['roll_widths']=[0];
    if ($case==='duplicate-code') $offer['code']='dias_sticker_white';
    if ($case==='invalid-lamination') $bad['price_profiles']['plenka_default']['laminaciya']['mat_gloss']['variants'][0]['offer_codes']=['custom_offer'];
    $failed=false;
    try { WideformatValidator::validate($bad); } catch (RuntimeException) { $failed=true; }
    assert($failed,$case.' must be rejected');
    unset($offer);
}
require_once dirname(__DIR__).'/app/Calculation/Wideformat/FilmCalculator.php';
$filmParams=['material_id'=>'plenka_white','quality_id'=>'interior','width_mm'=>700,'height_mm'=>800,'quantity'=>1];
$expected=(new CalcV2\Calculation\Wideformat\FilmCalculator($config))->calculate($filmParams,true);
foreach ($config['modules']['plenka']['materials']['plenka_white']['offers'] as &$offer) $offer['print']['waste_price_m2_by_quality']['interior']=null;
unset($offer);
$actual=(new CalcV2\Calculation\Wideformat\FilmCalculator($config))->calculate($filmParams,true);
assert($expected===$actual,'Empty per-quality waste override must use general price');
echo "Wideformat catalogue validation and custom sticker supplier OK\n";
