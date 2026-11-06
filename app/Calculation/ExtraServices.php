<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use RuntimeException;

/**
 * Дополнительные услуги заказа (доставка, дизайн-макет и т. п.) — общий список
 * «Настроек системы». Каждая услуга сама указывает модули, где она доступна.
 * Калькуляторы получают список в конфигурации под ключом EXTRA_SERVICES
 * (его подставляет SystemSettings::apply) и добавляют услугу к цене по её стоимости,
 * без наценки, как прежние «Доп. услуги» цифровой печати.
 */
final class ExtraServices
{
    public const CONFIG_KEY = 'EXTRA_SERVICES';

    /** Модули, в которых работают доп. услуги (порядок — как в меню). */
    public const MODULES = [
        'sheet' => 'Листовая продукция',
        'notepad' => 'Блокноты',
        'brochure' => 'Брошюры',
        'calendar' => 'Календари',
        'film' => 'Плёнка',
        'banner' => 'Баннеры',
        'other' => 'Прочее',
        'stickers' => 'Стикеры',
        'laser' => 'Лазерная гравировка',
    ];

    /** Способы расчёта: за заказ или за каждое изделие тиража. */
    public const TYPES = ['fixed', 'per_piece'];

    /** @param array<string,mixed> $config @return array<string,array<string,mixed>> услуги, доступные модулю */
    public static function forModule(array $config, string $module): array
    {
        $all = is_array($config[self::CONFIG_KEY] ?? null) ? $config[self::CONFIG_KEY] : [];
        $out = [];
        foreach ($all as $name => $row) {
            if (!is_array($row) || trim((string)$name) === '') continue;
            if (!in_array($module, array_map('strval', (array)($row['modules'] ?? [])), true)) continue;
            $out[(string)$name] = $row;
        }
        return $out;
    }

    /** @param array<string,mixed> $config @return list<array{id:string,label:string}> */
    public static function meta(array $config, string $module): array
    {
        $out = [];
        foreach (self::forModule($config, $module) as $name => $row) {
            $out[] = ['id' => $name, 'label' => $name];
        }
        return $out;
    }

    /** @param array<string,mixed> $config @return list<string> выбранные услуги без повторов */
    public static function normalizeSelection(mixed $raw, array $config, string $module): array
    {
        $available = self::forModule($config, $module);
        $out = [];
        foreach (is_array($raw) ? $raw : [] as $value) {
            $name = trim((string)$value);
            if ($name === '' || in_array($name, $out, true)) continue;
            if (!isset($available[$name])) throw new RuntimeException('Недоступная дополнительная услуга: ' . $name);
            $out[] = $name;
        }
        return $out;
    }

    /**
     * @param list<string> $names @param array<string,mixed> $config
     * @return array{0:list<array{name:string,cost:float,description:string}>,1:float}
     */
    public static function items(array $names, array $config, string $module, int $quantity): array
    {
        $available = self::forModule($config, $module);
        $items = [];
        $total = 0.0;
        foreach ($names as $name) {
            $row = $available[$name] ?? null;
            if (!is_array($row)) throw new RuntimeException('Дополнительная услуга не найдена: ' . $name);
            $price = max(0.0, (float)($row['price'] ?? 0));
            $perPiece = (string)($row['type'] ?? 'fixed') === 'per_piece';
            $cost = $perPiece ? $price * max(0, $quantity) : $price;
            $items[] = ['name' => $name, 'cost' => $cost, 'description' => $perPiece ? "{$quantity} шт. × {$price} ₽" : 'за заказ'];
            $total += $cost;
        }
        return [$items, $total];
    }
}
