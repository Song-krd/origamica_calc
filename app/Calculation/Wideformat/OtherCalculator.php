<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

/** «Прочее»: рулонная печать на прочих материалах, из постобработки — резка в размер. */
final class OtherCalculator extends RollPrintCalculator
{
    protected const MODULE = 'other';
    protected const ENGINE_MODULE = 'other';
    protected const TITLE = 'Прочее';

    protected function extraDefaults(array $module): array
    {
        return ['supplier_mode' => (string)($module['defaults']['supplier_mode'] ?? 'auto_cheapest')];
    }

    protected function normalizeServices(array $services, string $material, string $quality): array
    {
        return [
            'rezka_pryamaya' => in_array('rezka_pryamaya', $this->operationIds(), true) && !empty($services['rezka_pryamaya']),
        ];
    }

    protected function publicPostItem(array $item): array
    {
        $row = ['id' => (string)($item['id'] ?? ''), 'label' => (string)($item['group_label'] ?? ($item['label'] ?? ''))];
        if (array_key_exists('meters', $item)) $row['meters'] = (float)$item['meters'];
        return $row;
    }
}
