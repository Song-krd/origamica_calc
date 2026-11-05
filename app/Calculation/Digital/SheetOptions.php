<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use RuntimeException;

/** Presentation metadata is separate from PAPER_TYPES prices used by every engine. */
final class SheetOptions
{
    public static function normalize(array $config): array
    {
        $defaults = [
            'coated' => ['label' => 'Мелованная', 'sortOrder' => 10],
            'designer' => ['label' => 'Дизайнерская', 'sortOrder' => 20],
            'offset' => ['label' => 'Офсетная', 'sortOrder' => 30],
            'other' => ['label' => 'Прочие материалы', 'sortOrder' => 40],
        ];
        $config['PAPER_GROUPS'] = is_array($config['PAPER_GROUPS'] ?? null) ? $config['PAPER_GROUPS'] : $defaults;
        $config['PAPER_DETAILS'] = is_array($config['PAPER_DETAILS'] ?? null) ? $config['PAPER_DETAILS'] : [];
        foreach (array_keys((array)($config['PAPER_TYPES'] ?? [])) as $name) {
            if (isset($config['PAPER_DETAILS'][$name])) continue;
            $group = preg_match('/^Мелованн/iu', (string)$name) ? 'coated'
                : (preg_match('/^Офсетн/iu', (string)$name) ? 'offset'
                : (preg_match('/^(Лён|Лен|Крафт|Пёрл|Перл|ТачПепер|Верже)$/iu', (string)$name) ? 'designer' : 'other'));
            if (!isset($config['PAPER_GROUPS'][$group])) $config['PAPER_GROUPS'][$group] = $defaults[$group];
            preg_match('/(\d+(?:[.,]\d+)?)\s*г(?:\b|\s|\/|$)/iu', (string)$name, $match);
            $config['PAPER_DETAILS'][$name] = ['group' => $group, 'density' => isset($match[1]) ? (float)str_replace(',', '.', $match[1]) : null];
        }
        $config['SHEET_OPTIONS'] = is_array($config['SHEET_OPTIONS'] ?? null) ? $config['SHEET_OPTIONS'] : [];
        $config['SHEET_OPTIONS']['quantityPresets'] ??= [50, 100, 200, 500, 1000];
        return $config;
    }

    public static function validate(array $config): void
    {
        foreach ((array)($config['PAPER_GROUPS'] ?? []) as $id => $group) {
            if (!is_array($group) || trim((string)($group['label'] ?? '')) === '' || !is_numeric($group['sortOrder'] ?? 0)) {
                throw new RuntimeException('У группы бумаги должны быть название и числовой порядок.');
            }
        }
        foreach ((array)($config['PAPER_DETAILS'] ?? []) as $name => $row) {
            if (!array_key_exists($name, (array)($config['PAPER_TYPES'] ?? []))) continue;
            if (!is_array($row) || !isset($config['PAPER_GROUPS'][$row['group'] ?? ''])) {
                throw new RuntimeException('Выберите существующую группу для бумаги «' . $name . '».');
            }
            $density = $row['density'] ?? null;
            if ($density !== null && $density !== '' && (!is_numeric($density) || (float)$density <= 0)) {
                throw new RuntimeException('Плотность бумаги должна быть положительной либо не задана.');
            }
        }
        $presets = $config['SHEET_OPTIONS']['quantityPresets'] ?? [];
        if (!is_array($presets) || count($presets) > 20) throw new RuntimeException('Укажите до 20 предустановленных тиражей.');
        foreach ($presets as $quantity) {
            if (!is_numeric($quantity) || (float)$quantity < 1 || (float)$quantity > 1000000000 || floor((float)$quantity) !== (float)$quantity) {
                throw new RuntimeException('Предустановленные тиражи должны быть положительными целыми числами.');
            }
        }
    }

    /** Public metadata contains no prices, tariffs or internal costs. */
    public static function meta(array $config): array
    {
        $config = self::normalize($config);
        $groups = [];
        foreach ($config['PAPER_GROUPS'] as $id => $group) {
            $groups[] = ['id' => (string)$id, 'label' => (string)($group['label'] ?? $id), 'sort_order' => (int)($group['sortOrder'] ?? 0)];
        }
        usort($groups, static fn(array $a, array $b): int => $a['sort_order'] <=> $b['sort_order']);
        $papers = [];
        foreach (array_keys((array)($config['PAPER_TYPES'] ?? [])) as $name) {
            $row = $config['PAPER_DETAILS'][$name] ?? [];
            $density = $row['density'] ?? null;
            $papers[] = ['id' => (string)$name, 'label' => (string)$name, 'group' => (string)($row['group'] ?? 'other'),
                'density' => is_numeric($density) && (float)$density > 0 ? (float)$density : null];
        }
        $presets = array_values(array_unique(array_map('intval', array_filter((array)$config['SHEET_OPTIONS']['quantityPresets'],
            static fn($x): bool => is_numeric($x) && (float)$x > 0 && (float)$x <= 1000000000 && floor((float)$x) === (float)$x))));
        return ['paper_groups' => $groups, 'paper_catalog' => $papers, 'quantity_presets' => array_slice($presets, 0, 20)];
    }
}
