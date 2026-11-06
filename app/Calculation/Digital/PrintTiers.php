<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

/**
 * Тариф печати по диапазонам листов без «скачка вниз»: заказ в нижнем диапазоне
 * никогда не стоит дороже, чем первый заказ следующего (более дешёвого) диапазона.
 */
final class PrintTiers
{
    /** диапазон => [граница, ключ следующего диапазона] */
    private const NEXT = [
        '0-10' => [10, '10-50'],
        '10-50' => [50, '50-100'],
        '50-100' => [100, '100-200'],
        '100-200' => [200, '>200'],
    ];

    /**
     * Цена за лист с ограничением сверху стоимостью первого заказа следующего диапазона.
     *
     * @param array<string,mixed> $prices цены за лист по диапазонам
     * @param bool $inclusive true, если граница входит в нижний диапазон (блокноты: 10 листов — ещё «0-10»)
     */
    public static function effectivePrice(array $prices, string $rangeKey, int $rangeSheets, bool $inclusive = false): float
    {
        $price = (float)($prices[$rangeKey] ?? $prices['0-10'] ?? 0);
        if (!isset(self::NEXT[$rangeKey]) || $rangeSheets <= 0) {
            return $price;
        }
        [$boundary, $nextKey] = self::NEXT[$rangeKey];
        $next = (float)($prices[$nextKey] ?? $prices['0-10'] ?? 0);
        $firstOfNext = $inclusive ? $boundary + 1 : $boundary;
        return min($price, $next * $firstOfNext / $rangeSheets);
    }
}
