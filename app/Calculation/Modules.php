<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use RuntimeException;

/**
 * Единый список модулей калькулятора и прайсов, по которым они считают.
 * Порядок — как в меню. Новый модуль добавляется здесь и в CalculationService::CALCULATORS.
 */
final class Modules
{
    /** Цифровая печать: прайс «digital». */
    public const DIGITAL = ['sheet', 'notepad', 'brochure', 'calendar'];
    /** Широкоформатная печать: прайс «wideformat». */
    public const WIDEFORMAT = ['film', 'banner', 'other', 'stickers'];
    /** Лазерная гравировка: прайс «laser». */
    public const LASER = 'laser';

    public const ALL = [...self::DIGITAL, ...self::WIDEFORMAT, self::LASER];

    public const LABELS = [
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

    /** Документ прайса (scope конфигурации), по которому считает модуль. */
    public static function scope(string $module): string
    {
        return match (true) {
            in_array($module, self::DIGITAL, true) => 'digital',
            in_array($module, self::WIDEFORMAT, true) => 'wideformat',
            $module === self::LASER => 'laser',
            default => throw new RuntimeException('Модуль ещё не перенесён в V2.'),
        };
    }
}
