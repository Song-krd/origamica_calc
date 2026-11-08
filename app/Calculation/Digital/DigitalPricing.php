<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use CalcV2\Calculation\MarkupPolicy;

/**
 * Общие правила прайса цифровой печати (sheet, notepad, brochure, calendar): разделы прайса,
 * раскладка на печатный лист SRA3, цены печати по диапазонам, наценка и округление.
 * Класс с трейтом хранит прайс модуля в $this->config и задаёт MODULE — id модуля.
 */
trait DigitalPricing
{
    /** @var array<string,mixed> */
    private array $config;

    /** @param array<string,mixed> $config прайс digital с «Настройками системы» */
    public function __construct(array $config)
    {
        $this->config = $config;
    }

    /** @return array<string,array<string,mixed>> */
    private function productFormats(): array
    {
        return (array)($this->config['SERVICES']['PRODUCT_FORMATS'] ?? []);
    }

    /** @return array<string,array<string,mixed>> */
    private function postProcessing(): array
    {
        return (array)($this->config['SERVICES']['POST_PROCESSING'] ?? []);
    }

    /** @return array<string,mixed> бумага → цена листа SRA3 */
    private function paperTypes(): array
    {
        return (array)($this->config['PAPER_TYPES'] ?? []);
    }

    private function paperPrice(string $paper): float
    {
        return max(0.0, (float)($this->paperTypes()[$paper] ?? 0));
    }

    /** @param array<string,mixed> $row формат, услуга или доп. услуга с полем modules */
    private function supportsModule(array $row, string $module): bool
    {
        return in_array($module, array_map('strval', (array)($row['modules'] ?? [])), true);
    }

    private function isPrintTypeKnown(string $type): bool
    {
        return $type !== '' && (array_key_exists($type, (array)($this->config['PRINT_PRICES'] ?? []))
            || array_key_exists($type, (array)($this->config['PRINT_COEFFICIENTS'] ?? [])));
    }

    /** @return list<string> типы печати прайса: с ценами по диапазонам и заданные коэффициентом */
    private function printTypeNames(): array
    {
        $types = [];
        foreach (array_keys((array)($this->config['PRINT_PRICES'] ?? [])) as $type) {
            $types[(string)$type] = true;
        }
        foreach (array_keys((array)($this->config['PRINT_COEFFICIENTS'] ?? [])) as $type) {
            $types[(string)$type] = true;
        }
        return array_keys($types);
    }

    /**
     * Цены печати типа по диапазонам листов: собственные из PRINT_PRICES, а если их нет —
     * коэффициент PRINT_COEFFICIENTS от цен 4+0 (для «…+1» — от 4+4).
     *
     * @return array<string,float|int|string>
     */
    private function printPrices(string $type): array
    {
        $prices = (array)($this->config['PRINT_PRICES'][$type] ?? []);
        if ($prices) {
            return $prices;
        }
        $coefficient = (float)($this->config['PRINT_COEFFICIENTS'][$type] ?? 1);
        $basePrices = (array)($this->config['PRINT_PRICES'][$this->coefficientBase($type)] ?? $this->config['PRINT_PRICES']['4+0'] ?? []);
        return array_map(static fn($price): float => (float)$price * $coefficient, $basePrices);
    }

    private function coefficientBase(string $type): string
    {
        return str_ends_with($type, '+1') ? '4+4' : '4+0';
    }

    /**
     * Сколько изделий помещается на печатное поле SRA3 с припуском на обрез:
     * без поворота или с поворотом на 90°, что даёт больше.
     *
     * @return array{pieces:int,orientation:string}
     */
    private function customLayout(int $width, int $height): array
    {
        $area = (array)($this->config['PRINTABLE_AREA'] ?? []);
        $printableWidth = max(1, (int)($area['width'] ?? 312));
        $printableHeight = max(1, (int)($area['height'] ?? 440));
        $bleed = max(0, (int)($area['bleed'] ?? 2));
        $itemWidth = $width + ($bleed * 2);
        $itemHeight = $height + ($bleed * 2);
        $normal = (int)(floor($printableWidth / $itemWidth) * floor($printableHeight / $itemHeight));
        $rotated = (int)(floor($printableWidth / $itemHeight) * floor($printableHeight / $itemWidth));
        return [
            'pieces' => max($normal, $rotated),
            'orientation' => $normal >= $rotated ? 'horizontal' : 'rotated',
        ];
    }

    /**
     * Форматы модуля для меню: явный sortOrder, затем привычный ряд A3…, «Кастомный» — последним.
     *
     * @param callable(string,array<string,mixed>):array<string,mixed> $row поля строки меню
     * @return list<array<string,mixed>>
     */
    private function formatOptions(callable $row): array
    {
        $formats = [];
        $index = 0;
        foreach ($this->productFormats() as $name => $format) {
            if (!$this->supportsModule((array)$format, self::MODULE)) {
                continue;
            }
            $formats[] = ['order' => $this->formatSortOrder((string)$name, (array)$format, $index++), 'row' => $row((string)$name, (array)$format)];
        }
        usort($formats, static fn(array $a, array $b): int => $a['order'] <=> $b['order']);
        return array_column($formats, 'row');
    }

    /** @param array<string,mixed> $row */
    private function formatSortOrder(string $name, array $row, int $originalIndex): int
    {
        if ($name === 'Кастомный') {
            return PHP_INT_MAX;
        }
        $explicit = $row['sortOrder'] ?? $row['sort_order'] ?? null;
        if (is_numeric($explicit) && (int)$explicit > 0) {
            return (int)$explicit;
        }
        $default = [
            'A3' => 100, 'A4' => 200, 'A5' => 300, 'A6' => 400, 'A7' => 500,
            'Визитка' => 600, 'Евро' => 700, 'Евро Визитка' => 800,
            'Квадрат 200×200' => 900, 'Квадрат 200x200' => 900,
        ];
        return $default[$name] ?? (10000 + $originalIndex);
    }

    private function markupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->config['MARKUP_THRESHOLDS'] ?? []));
    }

    private function taxRate(): float
    {
        return max(0.0, (float)($this->config['TAX_RATE'] ?? 0));
    }

    /** Цена клиенту округляется вверх до шага (50 ₽). */
    private function roundUp(float $value, float $step): float
    {
        return $step > 0 ? ceil(round($value / $step, 6)) * $step : $value;
    }

    private function money(float $value): float
    {
        return round($value + 0.0000001, 2);
    }

    private function percent(float $value): float
    {
        return round($value + 0.0000001, 1);
    }
}
