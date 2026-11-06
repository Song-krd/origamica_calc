<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

/**
 * Тариф печати по диапазонам листов без «скачка вниз»: заказ в нижнем диапазоне
 * никогда не стоит дороже, чем первый заказ следующего (более дешёвого) диапазона.
 */
final class PrintTiers
{
    /** диапазон => [первый лист следующего диапазона, ключ следующего диапазона] */
    private const NEXT = [
        '0-10' => [11, '10-50'],
        '10-50' => [51, '50-100'],
    ];

    /**
     * Диапазон тарифа по числу листов SRA3: до 10 включительно, 11–50 включительно,
     * от 51 и выше (колонка «50-100» действует на все большие тиражи).
     */
    public static function rangeKey(int $sheets): string
    {
        if ($sheets <= 10) return '0-10';
        if ($sheets <= 50) return '10-50';
        return '50-100';
    }

    /**
     * Цена за лист с ограничением сверху стоимостью первого заказа следующего диапазона.
     *
     * @param array<string,mixed> $prices цены за лист по диапазонам
     */
    public static function effectivePrice(array $prices, string $rangeKey, int $rangeSheets): float
    {
        $price = (float)($prices[$rangeKey] ?? $prices['0-10'] ?? 0);
        if (!isset(self::NEXT[$rangeKey]) || $rangeSheets <= 0) {
            return $price;
        }
        [$boundary, $nextKey] = self::NEXT[$rangeKey];
        $next = (float)($prices[$nextKey] ?? $prices['0-10'] ?? 0);
        return min($price, $next * $boundary / $rangeSheets);
    }
}
