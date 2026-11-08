<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

/** Баннеры: резка, проклейка края, люверсы, склейка полотен по изображению. */
final class BannerCalculator extends RollPrintCalculator
{
    protected const MODULE = 'banner';
    protected const ENGINE_MODULE = 'banner';
    protected const TITLE = 'Баннеры';
    protected const WITH_LAMINATIONS = true;

    protected function extraDefaults(array $module): array
    {
        return ['supplier_mode' => (string)($module['defaults']['supplier_mode'] ?? 'auto_cheapest')];
    }

    protected function extraMeta(array $module): array
    {
        return [
            'luvers_step_mm' => (float)($module['defaults']['luvers_step_mm'] ?? 300),
            'postprocessing_sides' => array_values((array)($module['postprocessing_sides'] ?? [])),
        ];
    }

    protected function normalizeServices(array $services, string $material, string $quality): array
    {
        $validOps = $this->operationIds();
        $sides = array_values(array_filter((array)($services['prokleyka_sides'] ?? []), static fn($v): bool => in_array($v, ['top','right','bottom','left'], true)));
        $defaultStep = (float)($this->core->moduleConfig(self::ENGINE_MODULE)['defaults']['luvers_step_mm'] ?? 300);
        return [
            'rezka_pryamaya' => in_array('rezka_pryamaya', $validOps, true) && !empty($services['rezka_pryamaya']),
            'prokleyka_sides' => in_array('prokleyka', $validOps, true) ? $sides : [],
            'luvers' => in_array('luvers', $validOps, true) && !empty($services['luvers']),
            'luvers_step' => max(50.0, (float)($services['luvers_step'] ?? $defaultStep)),
            'luvers_manual' => max(0, (int)($services['luvers_manual'] ?? 0)),
            'skleyka_image' => in_array('skleyka_image', $validOps, true) && !empty($services['skleyka_image']),
        ];
    }

    protected function publicPostItem(array $item): array
    {
        $row = ['id' => (string)($item['id'] ?? ''), 'label' => (string)($item['group_label'] ?? ($item['label'] ?? ''))];
        foreach (['meters','count','per_item_count','details','panel_count','seam_count'] as $key) {
            if (array_key_exists($key, $item)) $row[$key] = $item[$key];
        }
        return $row;
    }
}
