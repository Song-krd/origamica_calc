<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

use RuntimeException;

/** Печать на плёнке: резка в размер, ламинация, лак / фольга; менеджеру доступен режим «Срочно». */
final class FilmCalculator extends RollPrintCalculator
{
    protected const MODULE = 'film';
    protected const ENGINE_MODULE = 'plenka';
    protected const TITLE = 'Печать на плёнке';
    protected const WITH_LAMINATIONS = true;
    protected const SUPPLIER_MODES_ADMIN = ['auto_cheapest', 'auto_fastest', 'urgent', 'compare', 'manual'];
    protected const SUPPLIER_MODES_MANAGER = ['auto_cheapest', 'urgent'];

    protected function normalizeServices(array $services, string $material, string $quality): array
    {
        $lamination = (string)($services['laminaciya_id'] ?? '');
        if ($lamination !== '') {
            $valid = array_column($this->core->laminationTypes(self::ENGINE_MODULE, $material), 'id');
            if (!in_array($lamination, $valid, true)) throw new RuntimeException('Выбранная ламинация недоступна для материала.');
        }
        $lak = !empty($services['lak_folga']);
        // Ограничение legacy-формы: лак/фольга только белая плёнка + УФ.
        if ($lak && !($material === 'plenka_white' && $quality === 'uv')) throw new RuntimeException('Лак / фольга доступны только для белой плёнки при УФ-печати.');
        return [
            'rezka_pryamaya' => !empty($services['rezka_pryamaya']),
            'laminaciya_id' => $lamination,
            'lak_folga' => $lak,
        ];
    }

    protected function publicPostItem(array $item): array
    {
        $row = ['id' => (string)($item['id'] ?? ''), 'label' => (string)($item['group_label'] ?? ($item['label'] ?? ''))];
        if (($item['id'] ?? '') === 'laminaciya') $row['type'] = (string)($item['group_label'] ?? ($item['label'] ?? ''));
        return $row;
    }
}
