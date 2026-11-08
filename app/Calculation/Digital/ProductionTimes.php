<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use RuntimeException;

final class ProductionTimes
{
    public static function rules(array $config): array
    {
        static $defaults;
        $defaults ??= json_decode(file_get_contents(dirname(__DIR__, 3) . '/database/seeds/digital.json'), true, 512, JSON_THROW_ON_ERROR)['PRODUCTION_TIMES'];
        $overrides = $config['PRODUCTION_TIMES'] ?? [];
        if (!is_array($overrides)) throw new RuntimeException('Некорректные правила сроков.');
        $rules = [];
        foreach ($defaults as $module => $base) {
            $override = $overrides[$module] ?? [];
            if (!is_array($override)) throw new RuntimeException('Некорректное правило срока для изделия.');
            $rule = array_replace($base, $override);
            foreach (['base','lamination','small','large'] as $key) {
                if (!isset($base[$key])) continue;
                $range = $rule[$key];
                if (!is_array($range) || count($range) !== 2 || !self::whole($range[0] ?? null) || !self::whole($range[1] ?? null) || $range[0] > $range[1]) {
                    throw new RuntimeException('Проверьте диапазон рабочих дней: минимум должен быть не больше максимума.');
                }
            }
            if (isset($base['operations']) && (!is_array($rule['operations']) || !self::whole($rule['smallLimit'])
                || !self::whole($rule['growthStart']) || !self::whole($rule['growthStep']) || $rule['growthStep'] < 1)) {
                throw new RuntimeException('Проверьте тираж и шаг увеличения срока.');
            }
            $rules[$module] = $rule;
        }
        return $rules;
    }

    private static function whole(mixed $value): bool
    {
        return is_numeric($value) && (float)$value >= 0 && (float)(int)$value === (float)$value;
    }

    public static function calculate(array $config, string $module, int $quantity, array $items): array
    {
        $rule = self::rules($config)[$module];
        $laminated = false;
        $extraOps = [];
        foreach ($items as $item) {
            $name = (string)($item['name'] ?? '');
            if (($item['group'] ?? '') === 'lamination' || ($module === 'calendar' && ($item['lamination'] ?? '') !== '')
                || (in_array($module, ['notepad','brochure'], true) && str_contains($name, 'Ламинация'))) $laminated = true;
            if (in_array($name, $rule['operations'] ?? [], true)) $extraOps[] = $name;
        }
        [$min,$max] = $rule[$laminated ? 'lamination' : 'base'];
        $reason = $laminated ? 'с учётом ламинации' : 'стандартный срок';
        if ($extraOps) {
            $small = $quantity <= $rule['smallLimit'];
            $extra = $small ? 0 : max(0, (int)ceil(($quantity - $rule['growthStart']) / $rule['growthStep']));
            [$lo,$hi] = $rule[$small ? 'small' : 'large'];
            $min = max($min, $lo + $extra);
            $max = max($max, $hi + $extra);
            $reason = 'с учётом доп. обработки: ' . implode(', ', $extraOps);
        }
        return ['min_days' => $min,'max_days' => $max,'label' => "{$min}–{$max} раб. дня",'reason' => $reason];
    }
}
