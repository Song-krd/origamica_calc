<?php
declare(strict_types=1);
namespace CalcV2\Configuration;

use RuntimeException;
use CalcV2\Calculation\MarkupPolicy;

require_once __DIR__ . '/../Calculation/MarkupPolicy.php';

/** Checks references and editable commercial values before a revision is saved. */
final class WideformatValidator
{
    public static function validate(array $data): void
    {
        MarkupPolicy::validateThresholds($data['calculation']['markup_thresholds'] ?? null);
        $slider = $data['calculation']['markup_slider'] ?? [];
        if (!is_array($slider)) throw new RuntimeException('Некорректные ограничения ручной наценки.');
        self::number($slider['min'] ?? 0, 'Минимальная наценка');
        self::number($slider['max'] ?? 150, 'Максимальная наценка');
        self::number($slider['step'] ?? 1, 'Шаг наценки', true);
        if ((float)($slider['min'] ?? 0) > (float)($slider['max'] ?? 150)) {
            throw new RuntimeException('Минимальная наценка не должна превышать максимальную.');
        }
        foreach (['suppliers','modules','price_profiles'] as $key) {
            if (!isset($data[$key]) || !is_array($data[$key])) throw new RuntimeException("Отсутствует справочник {$key}.");
        }
        $suppliers=$data['suppliers'];
        foreach ($suppliers as $supplier) {
            self::name($supplier['name'] ?? null, 'поставщика');
            foreach (['priority','margin_percent','default_lead_time_days'] as $key) self::number($supplier[$key] ?? 0, $key);
            foreach ((array)($supplier['priority_by_module'] ?? []) as $value) if ($value !== null) self::number($value, 'priority_by_module');
        }
        $codes=[];
        foreach ($data['modules'] as $module) {
            if (!isset($data['price_profiles'][$module['price_profile'] ?? ''])) throw new RuntimeException('Не найден профиль постобработки модуля.');
            foreach ($module['quality_labels'] ?? [] as $label) self::name($label, 'качества печати');
            foreach ($module['materials'] ?? [] as $material) {
                self::name($material['name'] ?? null, 'материала');
                foreach ($material['offers'] ?? [] as $offer) {
                    $sid=(string)($offer['supplier_id'] ?? '');
                    if (($sid !== '' || ($offer['enabled'] ?? true)) && !isset($suppliers[$sid])) throw new RuntimeException('Выберите существующего поставщика предложения.');
                    $code=(string)($offer['code'] ?? '');
                    if ($code === '' || isset($codes[$code])) throw new RuntimeException('Коды предложений должны быть непустыми и уникальными.');
                    $codes[$code]=$sid;
                    $prices=$offer['print']['price_m2'] ?? [];
                    if (!is_array($prices)) throw new RuntimeException('Некорректная таблица цен предложения.');
                    if (($offer['enabled'] ?? true) && !$prices) throw new RuntimeException('Добавьте хотя бы одну цену активному предложению.');
                    foreach ($prices as $quality=>$price) {
                        if (!array_key_exists($quality, $module['quality_labels'] ?? [])) throw new RuntimeException('Неизвестное качество печати в предложении.');
                        self::number($price,'Цена печати');
                    }
                    foreach ($offer['print']['waste_price_m2_by_quality'] ?? [] as $price) if ($price !== null) self::number($price,'Перерасход');
                    foreach (['waste_price_m2','lead_time_days'] as $key) if (isset($offer['print'][$key])) self::number($offer['print'][$key],$key);
                    self::widths($offer['tech']['roll_widths'] ?? [], (bool)($offer['enabled'] ?? true));
                    self::number($offer['tech']['side_margin_mm'] ?? 0,'Боковой запас');
                    if (isset($offer['tech']['sticker_roll_width_mm'])) self::number($offer['tech']['sticker_roll_width_mm'],'Рабочая ширина стикеров',true);
                }
            }
        }
        foreach ($data['price_profiles'] as $profile) self::profile($profile,$suppliers,$codes);
    }

    private static function profile(array $node, array $suppliers, array $codes): void
    {
        if (isset($node['price_by_supplier'])) foreach ($node['price_by_supplier'] as $sid=>$price) {
            if (!isset($suppliers[$sid])) throw new RuntimeException('Тариф ссылается на удалённого поставщика.');
            self::number($price,'Тариф постобработки');
        }
        if (isset($node['variants'])) foreach ($node['variants'] as $variant) {
            $sid=$variant['supplier_id'] ?? '';
            if (!isset($suppliers[$sid])) throw new RuntimeException('Выберите поставщика варианта постобработки.');
            self::name($variant['name'] ?? null,'варианта постобработки');
            self::number($variant['price_m2'] ?? null,'Цена постобработки');
            self::widths($variant['roll_widths'] ?? [],false);
            foreach ($variant['offer_codes'] ?? [] as $code) {
                if (!isset($codes[$code]) || $codes[$code] !== $sid) throw new RuntimeException('Ограничение ламинации должно ссылаться на предложение выбранного поставщика.');
            }
        }
        foreach ($node as $key=>$value) {
            if (in_array($key,['price_by_supplier','variants'],true)) continue;
            if (is_array($value)) self::profile($value,$suppliers,$codes);
        }
    }
    private static function name(mixed $value, string $kind): void
    {
        if (!is_string($value) || trim($value)==='') throw new RuntimeException("Укажите название {$kind}.");
    }
    private static function number(mixed $value, string $label, bool $positive=false): void
    {
        if (!is_numeric($value) || !is_finite((float)$value) || ($positive ? (float)$value <= 0 : (float)$value < 0)) throw new RuntimeException("{$label}: укажите ".($positive?'положительное':'неотрицательное').' число.');
    }
    private static function widths(mixed $values, bool $required): void
    {
        if (!is_array($values) || ($required && !$values)) throw new RuntimeException('Укажите ширины рулонов активного предложения.');
        foreach ($values as $value) self::number($value,'Ширина рулона',true);
    }
}
