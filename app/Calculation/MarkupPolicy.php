<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use RuntimeException;

/** Shared validation for percentages and ordered cost brackets. */
final class MarkupPolicy
{
    /** Weighted rate: each bracket's percentage applies only to its share of cost. */
    public static function progressiveRate(float $cost, array $rows): float
    {
        self::validateThresholds($rows);
        if (!is_finite($cost) || $cost < 0) throw new RuntimeException('Некорректная база наценки.');
        if ($cost === 0.0) return 0.0;
        $lower = 0.0;
        $markup = 0.0;
        foreach ($rows as $row) {
            $upper = $row['max'] === null ? $cost : min($cost, (float)$row['max']);
            $markup += ($upper - $lower) * (float)$row['markup'];
            if ($upper >= $cost) break;
            $lower = $upper;
        }
        return $markup / $cost;
    }

    public static function manualPercent(mixed $value, float $min = 0, float $max = 300): ?float
    {
        if ($value === null || $value === '') return null;
        if (!is_numeric($value) || !is_finite((float)$value) || (float)$value < $min || (float)$value > $max) {
            throw new RuntimeException("Наценка: укажите число от {$min} до {$max}%.");
        }
        return (float)$value;
    }

    public static function validateThresholds(mixed $rows): void
    {
        if (!is_array($rows) || !$rows || !array_is_list($rows)) {
            throw new RuntimeException('Укажите хотя бы один диапазон наценки.');
        }
        $previous = 0.0;
        foreach ($rows as $i => $row) {
            if (!is_array($row) || !array_key_exists('max', $row) || !array_key_exists('markup', $row)
                || !is_numeric($row['markup']) || !is_finite((float)$row['markup']) || (float)$row['markup'] < 0) {
                throw new RuntimeException('Диапазон наценки должен содержать границу и неотрицательную ставку.');
            }
            if ($row['max'] === null) {
                if ($i !== count($rows) - 1) throw new RuntimeException('Диапазон «и выше» должен быть последним.');
                continue;
            }
            if (!is_numeric($row['max']) || !is_finite((float)$row['max']) || (float)$row['max'] <= $previous) {
                throw new RuntimeException('Границы наценки должны быть положительными и строго возрастать.');
            }
            $previous = (float)$row['max'];
        }
        if ($rows[count($rows) - 1]['max'] !== null) {
            throw new RuntimeException('Последний диапазон наценки должен иметь пустую границу «и выше».');
        }
    }
}
