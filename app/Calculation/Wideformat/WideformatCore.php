<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Wideformat;

use CalcV2\Calculation\ExtraServices;
use CalcV2\Calculation\MarkupPolicy;
use RuntimeException;

/**
 * Серверный порт legacy WideformatCore.
 * Цель миграции — воспроизводить текущую математику shirka/calculator-core.js,
 * но не отдавать менеджеру закупочные цены и поставщиков.
 */
final class WideformatCore
{
    /** @var array<string,mixed> */
    private array $config;

    /** @param array<string,mixed> $config */
    public function __construct(array $config)
    {
        $this->config = $config;
    }

    /** @return array<string,mixed> */
    public function config(): array { return $this->config; }

    /** @return array<string,mixed> */
    public function moduleConfig(string $moduleId): array
    {
        $row = $this->config['modules'][$moduleId] ?? null;
        if (!is_array($row)) throw new RuntimeException('Модуль не найден в wideformat: ' . $moduleId);
        return $row;
    }

    /** @return array<string,mixed> */
    public function calculationConfig(): array
    {
        return is_array($this->config['calculation'] ?? null) ? $this->config['calculation'] : [];
    }

    /** @return array<string,mixed>|null */
    public function supplier(string $supplierId): ?array
    {
        $row = $this->config['suppliers'][$supplierId] ?? null;
        return is_array($row) ? ['id' => $supplierId] + $row : null;
    }

    /** @return list<array<string,mixed>> */
    public function suppliers(): array
    {
        $out = [];
        foreach ((array)($this->config['suppliers'] ?? []) as $id => $row) {
            if (!is_array($row) || ($row['enabled'] ?? true) === false) continue;
            $out[] = ['id' => (string)$id] + $row;
        }
        usort($out, fn(array $a, array $b): int => $this->num($a['priority'] ?? 0) <=> $this->num($b['priority'] ?? 0));
        return $out;
    }

    /** @return list<array<string,mixed>> */
    public function operations(string $moduleId): array
    {
        $out = [];
        foreach ((array)($this->config['operations'] ?? []) as $id => $row) {
            if (!is_array($row) || !$this->operationAvailable($moduleId, (string)$id)) continue;
            $out[] = ['id' => (string)$id] + $row;
        }
        return $out;
    }

    public function operationAvailable(string $moduleId, string $operationId): bool
    {
        $row = $this->config['operations'][$operationId] ?? null;
        if (!is_array($row) || !is_array($row['module'] ?? null)) return false;
        return in_array($moduleId, $row['module'], true);
    }

    /** @return list<array<string,mixed>> */
    public function materials(string $moduleId): array
    {
        $out = [];
        foreach ((array)($this->moduleConfig($moduleId)['materials'] ?? []) as $id => $row) {
            if (!is_array($row) || ($row['enabled'] ?? true) === false) continue;
            $out[] = ['id' => (string)$id] + $row;
        }
        return $out;
    }

    /** @return array<string,mixed>|null */
    public function material(string $moduleId, string $materialId): ?array
    {
        $row = $this->moduleConfig($moduleId)['materials'][$materialId] ?? null;
        return is_array($row) ? ['id' => $materialId] + $row : null;
    }

    /** @return list<array<string,mixed>> */
    public function materialOffers(?array $material, string $supplierId = ''): array
    {
        if (!$material) return [];
        $out = [];
        foreach ((array)($material['offers'] ?? []) as $offer) {
            if (!is_array($offer) || ($offer['enabled'] ?? true) === false) continue;
            $supplier = $this->supplier((string)($offer['supplier_id'] ?? ''));
            if (!$supplier || ($supplier['enabled'] ?? true) === false) continue;
            if ($supplierId !== '' && (string)($offer['supplier_id'] ?? '') !== $supplierId) continue;
            $out[] = $offer;
        }
        return $out;
    }

    /** @return list<array{id:string,label:string,group:string}> */
    public function availableMaterialTypes(string $moduleId, string $supplierId = ''): array
    {
        $out = [];
        foreach ($this->materials($moduleId) as $material) {
            if (!$this->materialOffers($material, $supplierId)) continue;
            $out[] = [
                'id' => (string)$material['id'],
                'label' => (string)($material['name'] ?? $material['id']),
                'group' => (string)($material['group'] ?? ''),
            ];
        }
        return $out;
    }

    /** @return list<array{id:string,label:string}> */
    public function availableQualities(string $moduleId, string $materialId = '', string $supplierId = ''): array
    {
        $materials = $materialId !== '' ? [$this->material($moduleId, $materialId)] : $this->materials($moduleId);
        $used = [];
        $out = [];
        foreach ($materials as $material) {
            if (!$material) continue;
            foreach ($this->materialOffers($material, $supplierId) as $offer) {
                $prices = is_array($offer['print']['price_m2'] ?? null) ? $offer['print']['price_m2'] : [];
                foreach (array_keys($prices) as $qualityId) {
                    $qualityId = (string)$qualityId;
                    if (isset($used[$qualityId])) continue;
                    $used[$qualityId] = true;
                    $out[] = ['id' => $qualityId, 'label' => $this->qualityLabel($moduleId, $qualityId)];
                }
            }
        }
        return $out;
    }

    public function qualityLabel(string $moduleId, string $qualityId): string
    {
        $labels = (array)($this->moduleConfig($moduleId)['quality_labels'] ?? []);
        return (string)($labels[$qualityId] ?? $qualityId);
    }

    /** @return list<array{id:string,label:string}> */
    public function laminationTypes(string $moduleId, string $materialId = '', string $supplierId = ''): array
    {
        if (!$this->operationAvailable($moduleId, 'laminaciya')) return [];
        $profile = $this->priceProfile($moduleId);
        $rows = is_array($profile['laminaciya'] ?? null) ? $profile['laminaciya'] : [];
        $material = $materialId !== '' ? $this->material($moduleId, $materialId) : null;
        $offers = $material ? $this->materialOffers($material, $supplierId) : [];
        $out = [];
        foreach ($rows as $id => $item) {
            if (!is_array($item)) continue;
            $available = !$offers;
            foreach ($offers as $offer) {
                if ($this->laminationVariant($item, $offer) !== null) { $available = true; break; }
            }
            if (!$available) continue;
            $out[] = ['id' => (string)$id, 'label' => (string)($item['name'] ?? $id)];
        }
        return $out;
    }

    public function defaultMarkupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->calculationConfig()['markup_thresholds'] ?? []));
    }

    /** @return array<string,mixed> */
    public function commercialPrice(float $cost, ?float $customMarkupPercent = null): array
    {
        $calc = $this->calculationConfig();
        $default = $this->defaultMarkupRate($cost);
        $custom = $this->normalizeCustomMarkupPercent($customMarkupPercent);
        $rate = $custom === null ? $default : $custom / 100.0;
        $markup = $cost * $rate;
        $raw = $cost + $markup;
        $step = $this->num($calc['selling_round_step'] ?? ($calc['round_step'] ?? 1), 1);
        $selling = $this->roundNearest($raw, $step);
        $taxRate = $this->num($calc['tax_rate'] ?? 0);
        $tax = $selling * $taxRate;
        $profit = $selling - $tax - $cost;
        return [
            'default_markup_percent' => $default * 100,
            'markup_percent' => $rate * 100,
            'markup_amount' => $markup,
            'markup_source' => $custom === null ? 'threshold' : 'manual',
            'selling_price_raw' => $raw,
            'selling_price' => $selling,
            'tax_rate' => $taxRate,
            'tax' => $tax,
            'profit' => $profit,
            'profitability_percent' => $cost > 0 ? $profit / $cost * 100 : 0,
            'margin_percent' => $selling > 0 ? $profit / $selling * 100 : 0,
        ];
    }

    /**
     * Доп. услуги из «Настроек системы»: прибавляются к цене после наценки и округления
     * по своей стоимости (без наценки), входят в себестоимость; налог — от итоговой выручки.
     *
     * @param array<string,mixed> $commercial результат commercialPrice()
     * @param list<string> $names выбранные услуги (уже проверенные калькулятором)
     * @return array<string,mixed>
     */
    public function withExtraServices(array $commercial, float $cost, array $names, string $module, int $quantity): array
    {
        [$items, $extra] = $names && $module !== '' ? ExtraServices::items($names, $this->config, $module, $quantity) : [[], 0.0];
        $commercial['extra_services'] = $items;
        $commercial['extra_services_cost'] = $extra;
        if ($extra <= 0) return $commercial;
        $selling = (float)$commercial['selling_price'] + $extra;
        $tax = $selling * (float)$commercial['tax_rate'];
        $profit = $selling - $tax - $cost - $extra;
        $commercial['selling_price_raw'] = (float)$commercial['selling_price_raw'] + $extra;
        $commercial['selling_price'] = $selling;
        $commercial['tax'] = $tax;
        $commercial['profit'] = $profit;
        $commercial['profitability_percent'] = ($cost + $extra) > 0 ? $profit / ($cost + $extra) * 100 : 0;
        $commercial['margin_percent'] = $selling > 0 ? $profit / $selling * 100 : 0;
        return $commercial;
    }

    /** @param array<string,mixed> $rawParams @return array<string,mixed> */
    public function calculate(string $moduleId, array $rawParams): array
    {
        $params = $this->normalizeParams($rawParams);
        $mode = (string)$params['supplierMode'];
        $material = $this->material($moduleId, (string)$params['materialTypeId']);
        $candidates = [];
        $unavailable = [];
        if (!$material) {
            return [
                'moduleId' => $moduleId, 'params' => $params, 'mode' => $mode,
                'selected' => null, 'candidates' => [],
                'unavailable' => [['reason' => 'Материал не найден']],
                'currency' => (string)($this->calculationConfig()['currency'] ?? '₽'),
            ];
        }
        $supplierFilter = $mode === 'manual' ? (string)$params['supplierId'] : '';
        foreach ($this->materialOffers($material, $supplierFilter) as $offer) {
            $candidate = $this->calculateCandidate($moduleId, $params, $material, $offer);
            if (($candidate['ok'] ?? false) === true) $candidates[] = $candidate;
            else $unavailable[] = $candidate;
        }
        $sorted = $this->sortResults($mode, $candidates);
        $calc = $this->calculationConfig();
        return [
            'moduleId' => $moduleId,
            'params' => $params,
            'mode' => $mode,
            'selected' => $sorted[0] ?? null,
            'candidates' => $sorted,
            'unavailable' => $unavailable,
            'currency' => (string)($calc['currency'] ?? '₽'),
            'round_step' => $this->num($calc['round_step'] ?? 1, 1),
        ];
    }

    /** @return array<string,mixed> */
    private function priceProfile(string $moduleId): array
    {
        $profileId = (string)($this->moduleConfig($moduleId)['price_profile'] ?? '');
        $row = $this->config['price_profiles'][$profileId] ?? null;
        if (!is_array($row)) throw new RuntimeException('Профиль цен не найден: ' . $profileId);
        return $row;
    }

    private function offerHasQuality(array $offer, string $qualityId): bool
    {
        $prices = $offer['print']['price_m2'] ?? null;
        return is_array($prices) && array_key_exists($qualityId, $prices);
    }

    private function wastePrice(array $print, string $qualityId): float
    {
        $by = $print['waste_price_m2_by_quality'] ?? null;
        if (is_array($by) && isset($by[$qualityId])) return $this->num($by[$qualityId]);
        return $this->num($print['waste_price_m2'] ?? 0);
    }

    /** @return array<string,mixed>|null */
    private function laminationVariant(array $item, array $offer): ?array
    {
        if (is_array($item['variants'] ?? null)) {
            $code = (string)($offer['code'] ?? '');
            foreach ($item['variants'] as $variant) {
                if (!is_array($variant)) continue;
                if (!empty($variant['supplier_id']) && (string)$variant['supplier_id'] !== (string)($offer['supplier_id'] ?? '')) continue;
                if (!empty($variant['offer_code_prefix']) && !str_starts_with($code, (string)$variant['offer_code_prefix'])) continue;
                if (is_array($variant['offer_codes'] ?? null) && !in_array($code, $variant['offer_codes'], true)) continue;
                return $variant;
            }
            return null;
        }
        if (is_array($item['price_by_supplier'] ?? null) && array_key_exists((string)$offer['supplier_id'], $item['price_by_supplier'])) {
            return [
                'supplier_id' => (string)$offer['supplier_id'],
                'name' => $item['name'] ?? '',
                'roll_width_source' => $item['roll_width_source'] ?? null,
                'roll_widths' => (array)($item['roll_widths'] ?? []),
                'price_m2' => $this->num($item['price_by_supplier'][(string)$offer['supplier_id']] ?? 0),
            ];
        }
        return null;
    }

    private function operationPrice(array $profile, string $operationId, string $supplierId): ?float
    {
        $operation = $profile[$operationId] ?? null;
        if (!is_array($operation) || !is_array($operation['price_by_supplier'] ?? null) || !array_key_exists($supplierId, $operation['price_by_supplier'])) return null;
        return $this->num($operation['price_by_supplier'][$supplierId] ?? 0);
    }

    /** @param array<string,mixed> $params @return array<string,mixed> */
    private function productionSize(string $moduleId, array $params, array $offer): array
    {
        $profile = $this->priceProfile($moduleId);
        $services = is_array($params['services'] ?? null) ? $params['services'] : [];
        $reserves = ['top' => 0.0, 'right' => 0.0, 'bottom' => 0.0, 'left' => 0.0];
        $sides = $this->normalizeSides($services['prokleyka_sides'] ?? []);
        $prokleyka = is_array($profile['prokleyka'] ?? null) ? $profile['prokleyka'] : [];
        $prokleykaPrice = $this->operationAvailable($moduleId, 'prokleyka') ? $this->operationPrice($profile, 'prokleyka', (string)$offer['supplier_id']) : null;
        if ($prokleykaPrice !== null && ($prokleyka['affects_layout'] ?? true) !== false) {
            foreach (array_keys($reserves) as $side) if ($sides[$side]) $reserves[$side] = max($reserves[$side], $this->num($prokleyka['reserve_mm'] ?? 0));
        }
        $luvers = is_array($profile['luvers'] ?? null) ? $profile['luvers'] : [];
        $luversPrice = $this->operationAvailable($moduleId, 'luvers') ? $this->operationPrice($profile, 'luvers', (string)$offer['supplier_id']) : null;
        if (!empty($services['luvers']) && $luversPrice !== null && ($luvers['affects_layout'] ?? true) !== false) {
            $reserve = $this->num($luvers['reserve_mm'] ?? 0);
            if (($luvers['add_reserve_to_all_sides'] ?? true) !== false) {
                foreach (array_keys($reserves) as $side) $reserves[$side] = max($reserves[$side], $reserve);
            }
        }
        return [
            'width_mm' => $params['widthMm'] + $reserves['left'] + $reserves['right'],
            'height_mm' => $params['heightMm'] + $reserves['top'] + $reserves['bottom'],
            'reserves' => $reserves,
        ];
    }

    /** @return array<string,mixed>|null */
    private function optimalLayout(array $offer, float $productionWidthMm, float $productionHeightMm, bool $allowPaneling): ?array
    {
        $tech = is_array($offer['tech'] ?? null) ? $offer['tech'] : [];
        $widths = array_values(array_map('floatval', (array)($tech['roll_widths'] ?? [])));
        sort($widths, SORT_NUMERIC);
        $sideMargin = $this->num($tech['side_margin_mm'] ?? 0);
        $result = null;
        foreach ($widths as $rollWidth) {
            $printable = $rollWidth - $sideMargin * 2;
            if ($productionWidthMm <= $printable) {
                $result = $this->chooseLayout($result, [
                    'roll_width_mm' => $rollWidth, 'printable_width_mm' => $printable,
                    'paid_width_mm' => $rollWidth, 'feed_length_mm' => $productionHeightMm,
                    'rotated' => false, 'paneling' => false,
                    'paid_area_m2' => $rollWidth * $productionHeightMm / 1000000,
                ]);
            }
            if ($productionHeightMm <= $printable) {
                $result = $this->chooseLayout($result, [
                    'roll_width_mm' => $rollWidth, 'printable_width_mm' => $printable,
                    'paid_width_mm' => $rollWidth, 'feed_length_mm' => $productionWidthMm,
                    'rotated' => true, 'paneling' => false,
                    'paid_area_m2' => $rollWidth * $productionWidthMm / 1000000,
                ]);
            }
        }
        if ($result === null && $allowPaneling) {
            foreach ($widths as $rollWidth) {
                $printable = $rollWidth - $sideMargin * 2;
                if ($printable <= 0) continue;
                // Legacy-комментарий указывает, что платная площадь считается по полной ширине рулона.
                $paidWidth = $rollWidth;
                $panels = (int)ceil($productionWidthMm / $printable);
                if ($panels > 1) {
                    $result = $this->chooseLayout($result, [
                        'roll_width_mm' => $rollWidth, 'printable_width_mm' => $printable,
                        'paid_width_mm' => $paidWidth, 'feed_length_mm' => $productionHeightMm,
                        'rotated' => false, 'paneling' => true, 'panel_direction' => 'width',
                        'panel_count' => $panels, 'seam_count' => $panels - 1,
                        'seam_length_mm' => $productionHeightMm,
                        'paid_area_m2' => $paidWidth * $productionHeightMm * $panels / 1000000,
                    ]);
                }
                $panels = (int)ceil($productionHeightMm / $printable);
                if ($panels > 1) {
                    $result = $this->chooseLayout($result, [
                        'roll_width_mm' => $rollWidth, 'printable_width_mm' => $printable,
                        'paid_width_mm' => $paidWidth, 'feed_length_mm' => $productionWidthMm,
                        'rotated' => true, 'paneling' => true, 'panel_direction' => 'height',
                        'panel_count' => $panels, 'seam_count' => $panels - 1,
                        'seam_length_mm' => $productionWidthMm,
                        'paid_area_m2' => $paidWidth * $productionWidthMm * $panels / 1000000,
                    ]);
                }
            }
        }
        return $result;
    }

    /** @param array<string,mixed>|null $current @param array<string,mixed> $candidate @return array<string,mixed> */
    private function chooseLayout(?array $current, array $candidate): array
    {
        if ($current === null) return $candidate;
        if (!empty($current['paneling']) && !empty($candidate['paneling'])) {
            $cp = $this->num($current['panel_count'] ?? 1, 1);
            $np = $this->num($candidate['panel_count'] ?? 1, 1);
            $tol = $this->num($current['paid_area_m2'] ?? 0) * 0.05;
            if ($np < $cp && $candidate['paid_area_m2'] <= $current['paid_area_m2'] + $tol) return $candidate;
            if ($np === $cp && $candidate['paid_area_m2'] < $current['paid_area_m2']) return $candidate;
            return $current;
        }
        if ($candidate['paid_area_m2'] < $current['paid_area_m2']) return $candidate;
        if ($candidate['paid_area_m2'] == $current['paid_area_m2'] && $candidate['roll_width_mm'] < $current['roll_width_mm']) return $candidate;
        return $current;
    }

    /** @return array<string,mixed>|null */
    private function calculateLamination(string $moduleId, array $params, array $offer, array $productionSize, array $layout): ?array
    {
        if (!$this->operationAvailable($moduleId, 'laminaciya')) return null;
        $services = (array)($params['services'] ?? []);
        $lamId = (string)($services['laminaciya_id'] ?? '');
        if ($lamId === '') return null;
        $profile = $this->priceProfile($moduleId);
        $item = $profile['laminaciya'][$lamId] ?? null;
        if (!is_array($item)) return ['unavailable' => true, 'reason' => 'Выбранная ламинация не найдена'];
        $variant = $this->laminationVariant($item, $offer);
        if (!$variant) return ['unavailable' => true, 'reason' => 'У поставщика нет выбранной ламинации'];
        if (!array_key_exists('price_m2', $variant)) return ['unavailable' => true, 'reason' => 'У выбранной ламинации не указана цена'];
        $price = $this->num($variant['price_m2'] ?? 0);
        $source = (string)($variant['roll_width_source'] ?? ($item['roll_width_source'] ?? ''));
        if ($source === 'print_layout') {
            $roll = $this->num($layout['roll_width_mm']);
            $feed = $this->num($layout['feed_length_mm']);
            $areaPerItem = $roll * $feed / 1000000;
            $rotated = (bool)$layout['rotated'];
        } else {
            $widths = (array)($variant['roll_widths'] ?? ($item['roll_widths'] ?? []));
            $rollA = $this->minRollWidth($widths, $this->num($productionSize['width_mm']));
            $areaA = $rollA === null ? null : $rollA * $this->num($productionSize['height_mm']) / 1000000;
            $rollB = $this->minRollWidth($widths, $this->num($productionSize['height_mm']));
            $areaB = $rollB === null ? null : $rollB * $this->num($productionSize['width_mm']) / 1000000;
            if ($areaA === null && $areaB === null) return ['unavailable' => true, 'reason' => 'Изделие не помещается в рулоны выбранной ламинации'];
            if ($areaA !== null && ($areaB === null || $areaA <= $areaB)) {
                $roll = $rollA;
                $feed = $this->num($productionSize['height_mm']);
                $areaPerItem = $areaA;
                $rotated = false;
            } else {
                $roll = $rollB;
                $feed = $this->num($productionSize['width_mm']);
                $areaPerItem = (float)$areaB;
                $rotated = true;
            }
        }
        $area = $areaPerItem * (int)$params['quantity'];
        return [
            'id' => 'laminaciya', 'lamination_id' => $lamId,
            'label' => (string)($variant['name'] ?? ($item['name'] ?? $lamId)),
            'group_label' => (string)($item['name'] ?? $lamId), 'unit' => 'м²',
            'roll_width_mm' => $roll, 'feed_length_mm' => $feed, 'rotated' => $rotated,
            'area_m2' => $area, 'price_m2' => $price, 'cost' => $area * $price,
        ];
    }

    /** @return array<string,mixed>|null */
    private function calculateLakFolga(string $moduleId, array $params, array $offer): ?array
    {
        if (!$this->operationAvailable($moduleId, 'lak_folga') || empty($params['services']['lak_folga'])) return null;
        $price = $this->operationPrice($this->priceProfile($moduleId), 'lak_folga', (string)$offer['supplier_id']);
        if ($price === null) return ['unavailable' => true, 'reason' => 'Лак / фольга недоступны у выбранного поставщика'];
        $area = $params['widthMm'] * $params['heightMm'] / 1000000 * $params['quantity'];
        return ['id' => 'lak_folga', 'label' => 'Лак / фольга', 'unit' => 'м²', 'area_m2' => $area, 'price_m2' => $price, 'cost' => $area * $price];
    }

    /** @return array<string,mixed>|null */
    private function calculateRezka(string $moduleId, array $params, array $offer, array $productionSize): ?array
    {
        if (!$this->operationAvailable($moduleId, 'rezka_pryamaya') || empty($params['services']['rezka_pryamaya'])) return null;
        $profile = $this->priceProfile($moduleId);
        $price = $this->operationPrice($profile, 'rezka_pryamaya', (string)$offer['supplier_id']);
        if ($price === null) return null;
        $op = is_array($profile['rezka_pryamaya'] ?? null) ? $profile['rezka_pryamaya'] : [];
        $w = ($op['perimeter_base'] ?? '') === 'order' ? $params['widthMm'] : $productionSize['width_mm'];
        $h = ($op['perimeter_base'] ?? '') === 'order' ? $params['heightMm'] : $productionSize['height_mm'];
        $meters = (($w + $h) * 2) / 1000 * $params['quantity'];
        return ['id' => 'rezka_pryamaya', 'label' => 'Резка в размер', 'unit' => 'м/п', 'meters' => $meters, 'price_per_meter' => $price, 'cost' => $meters * $price];
    }

    /** @return array<string,mixed>|null */
    private function calculateProkleyka(string $moduleId, array $params, array $offer): ?array
    {
        if (!$this->operationAvailable($moduleId, 'prokleyka')) return null;
        $sides = $this->normalizeSides($params['services']['prokleyka_sides'] ?? []);
        if (!in_array(true, $sides, true)) return null;
        $price = $this->operationPrice($this->priceProfile($moduleId), 'prokleyka', (string)$offer['supplier_id']);
        if ($price === null) return null;
        $meters = 0.0;
        if ($sides['top']) $meters += $params['widthMm'] / 1000;
        if ($sides['bottom']) $meters += $params['widthMm'] / 1000;
        if ($sides['left']) $meters += $params['heightMm'] / 1000;
        if ($sides['right']) $meters += $params['heightMm'] / 1000;
        $meters *= $params['quantity'];
        return ['id' => 'prokleyka', 'label' => 'Проклейка края', 'unit' => 'м/п', 'meters' => $meters, 'price_per_meter' => $price, 'cost' => $meters * $price];
    }

    /** @return array<string,mixed>|null */
    private function calculateLuvers(string $moduleId, array $params, array $offer, array $productionSize): ?array
    {
        if (!$this->operationAvailable($moduleId, 'luvers') || empty($params['services']['luvers'])) return null;
        $profile = $this->priceProfile($moduleId);
        $op = is_array($profile['luvers'] ?? null) ? $profile['luvers'] : [];
        $price = $this->operationPrice($profile, 'luvers', (string)$offer['supplier_id']);
        if ($price === null) return null;
        $manual = max(0, (int)floor($this->num($params['services']['luvers_manual'] ?? 0)));
        $step = $this->num($params['services']['luvers_step'] ?? 0) ?: $this->num($op['default_step_mm'] ?? 250, 250);
        $modeMap = is_array($op['count_mode_by_supplier'] ?? null) ? $op['count_mode_by_supplier'] : [];
        $mode = (string)($modeMap[(string)$offer['supplier_id']] ?? 'per_side');
        if ($manual > 0) {
            $perItem = $manual;
            $details = 'вручную: ' . $manual . ' шт/изделие';
        } elseif ($mode === 'old_formula') {
            $perItem = (int)ceil((($productionSize['width_mm'] / 1000) + ($productionSize['height_mm'] / 1000)) / ($step / 1000)) * 2;
            $details = 'старая формула, шаг ' . $step . ' мм';
        } else {
            $edge = $this->num($op['edge_offset_mm'] ?? 0);
            $perW = $this->sideLuvers($this->num($productionSize['width_mm']), $step, $edge);
            $perH = $this->sideLuvers($this->num($productionSize['height_mm']), $step, $edge);
            $perItem = max($perW * 2 + $perH * 2 - 4, 0);
            $details = 'по сторонам: ширина ' . $perW . ', высота ' . $perH . ', шаг ' . $step . ' мм';
        }
        $count = $perItem * $params['quantity'];
        return ['id' => 'luvers', 'label' => 'Люверсы', 'unit' => 'шт.', 'count' => $count, 'per_item_count' => $perItem, 'price_per_item' => $price, 'cost' => $count * $price, 'details' => $details];
    }

    /** @return array<string,mixed>|null */
    private function calculateSkleyka(string $moduleId, array $params, array $offer, array $layout): ?array
    {
        if (!$this->operationAvailable($moduleId, 'skleyka_image') || empty($params['services']['skleyka_image']) || empty($layout['paneling']) || empty($layout['seam_count'])) return null;
        $price = $this->operationPrice($this->priceProfile($moduleId), 'skleyka_image', (string)$offer['supplier_id']);
        if ($price === null) return null;
        $meters = $layout['seam_count'] * $layout['seam_length_mm'] / 1000 * $params['quantity'];
        return ['id' => 'skleyka_image', 'label' => 'Склейка по изображению', 'unit' => 'м/п', 'meters' => $meters, 'seam_count' => $layout['seam_count'], 'panel_count' => $layout['panel_count'], 'price_per_meter' => $price, 'cost' => $meters * $price, 'details' => $layout['panel_count'] . ' частей, ' . $layout['seam_count'] . ' шов(ов) × ' . ($layout['seam_length_mm'] / 1000) . ' м'];
    }

    /** @param array<string,mixed> $params @return array<string,mixed> */
    private function calculateCandidate(string $moduleId, array $params, array $material, array $offer): array
    {
        $supplier = $this->supplier((string)($offer['supplier_id'] ?? ''));
        if (!$supplier) return ['ok' => false, 'material' => $material, 'offer' => $offer, 'reason' => 'Поставщик не найден: ' . ($offer['supplier_id'] ?? '')];
        if (!$this->offerHasQuality($offer, (string)$params['qualityId'])) return ['ok' => false, 'supplier' => $supplier, 'material' => $material, 'offer' => $offer, 'reason' => 'У предложения нет выбранного качества'];
        $production = $this->productionSize($moduleId, $params, $offer);
        $layout = $this->optimalLayout($offer, $this->num($production['width_mm']), $this->num($production['height_mm']), !empty($params['services']['skleyka_image']));
        if (!$layout) return ['ok' => false, 'supplier' => $supplier, 'material' => $material, 'offer' => $offer, 'reason' => 'Размер не помещается в доступные рулоны'];
        $lamination = $this->calculateLamination($moduleId, $params, $offer, $production, $layout);
        if (is_array($lamination) && !empty($lamination['unavailable'])) return ['ok' => false, 'supplier' => $supplier, 'material' => $material, 'offer' => $offer, 'reason' => $lamination['reason']];
        $lak = $this->calculateLakFolga($moduleId, $params, $offer);
        if (is_array($lak) && !empty($lak['unavailable'])) return ['ok' => false, 'supplier' => $supplier, 'material' => $material, 'offer' => $offer, 'reason' => $lak['reason']];
        $print = is_array($offer['print'] ?? null) ? $offer['print'] : [];
        $orderPer = $params['widthMm'] * $params['heightMm'] / 1000000;
        $productionPer = $production['width_mm'] * $production['height_mm'] / 1000000;
        $orderArea = $orderPer * $params['quantity'];
        $productionArea = $productionPer * $params['quantity'];
        $paidArea = $layout['paid_area_m2'] * $params['quantity'];
        $wasteArea = max($paidArea - $orderArea, 0);
        $printPrice = $this->num($print['price_m2'][(string)$params['qualityId']] ?? 0);
        $wastePrice = $this->wastePrice($print, (string)$params['qualityId']);
        $printCost = $orderArea * $printPrice;
        $wasteCost = $wasteArea * $wastePrice;
        $post = [];
        foreach ([
            $this->calculateRezka($moduleId, $params, $offer, $production),
            $this->calculateProkleyka($moduleId, $params, $offer),
            $this->calculateLuvers($moduleId, $params, $offer, $production),
            $this->calculateSkleyka($moduleId, $params, $offer, $layout),
            $lak, $lamination
        ] as $item) if (is_array($item) && empty($item['unavailable'])) $post[] = $item;
        $postCost = array_reduce($post, fn(float $sum, array $i): float => $sum + $this->num($i['cost'] ?? 0), 0.0);
        $rawCost = $printCost + $wasteCost + $postCost;
        $calc = $this->calculationConfig();
        $cost = $this->roundUp($rawCost, $this->num($calc['cost_round_step'] ?? 5, 5));
        $commercial = $this->withExtraServices($this->commercialPrice($cost, $params['customMarkupPercent']), $cost, $params['extraServices'], $params['extraModule'], (int)$params['quantity']);
        return [
            'ok' => true, 'moduleId' => $moduleId,
            'supplier' => [
                'id' => (string)$supplier['id'], 'name' => (string)($supplier['name'] ?? $supplier['id']),
                'short_name' => (string)($supplier['short_name'] ?? ($supplier['name'] ?? $supplier['id'])),
                'priority' => $this->num($supplier['priority_by_module'][$moduleId] ?? ($supplier['priority'] ?? 9999), 9999),
                'lead_time_days' => $this->num($print['lead_time_days'] ?? ($supplier['default_lead_time_days'] ?? 0)),
                'markup_percent' => $commercial['markup_percent'],
            ],
            'material' => ['id' => (string)$material['id'], 'name' => (string)($material['name'] ?? $material['id']), 'group' => (string)($material['group'] ?? '')],
            'offer' => ['supplier_id' => (string)$offer['supplier_id'], 'code' => (string)($offer['code'] ?? ''), 'name' => (string)($offer['name'] ?? ($material['name'] ?? '')), 'roll_widths' => array_values((array)($offer['tech']['roll_widths'] ?? []))],
            'quality' => ['id' => (string)$params['qualityId'], 'name' => $this->qualityLabel($moduleId, (string)$params['qualityId']), 'price_m2' => $printPrice],
            'dimensions' => ['width_mm' => $params['widthMm'], 'height_mm' => $params['heightMm'], 'production_width_mm' => $production['width_mm'], 'production_height_mm' => $production['height_mm'], 'reserves' => $production['reserves'], 'quantity' => $params['quantity']],
            'layout' => $layout,
            'areas' => ['order_area_m2' => $orderArea, 'print_area_m2' => $orderArea, 'production_area_m2' => $productionArea, 'paid_roll_area_m2' => $paidArea, 'waste_area_m2' => $wasteArea],
            'costs' => [
                'print_cost' => $printCost, 'waste_cost' => $wasteCost, 'postprocessing_cost' => $postCost,
                'supplier_cost_raw' => $rawCost, 'supplier_cost' => $cost,
                'cost_round_step' => $calc['cost_round_step'] ?? 5, 'selling_round_step' => $calc['selling_round_step'] ?? ($calc['round_step'] ?? 1),
                'default_markup_percent' => $commercial['default_markup_percent'], 'markup_percent' => $commercial['markup_percent'],
                'markup_amount' => $commercial['markup_amount'], 'markup_source' => $commercial['markup_source'],
                'tax_rate' => $commercial['tax_rate'], 'tax' => $commercial['tax'], 'profit' => $commercial['profit'],
                'profitability_percent' => $commercial['profitability_percent'], 'margin_percent' => $commercial['margin_percent'],
                'manager_price_raw' => $commercial['selling_price_raw'], 'manager_price' => $commercial['selling_price'],
                'extra_services_cost' => $commercial['extra_services_cost'],
            ],
            'extra_services' => $commercial['extra_services'],
            'postprocessing' => $post,
        ];
    }

    /** @param list<array<string,mixed>> $results @return list<array<string,mixed>> */
    private function sortResults(string $mode, array $results): array
    {
        usort($results, function(array $a, array $b) use ($mode): int {
            if ($mode === 'urgent') {
                // Срочно: сначала срок, затем приоритет и цена (резервный подрядчик выигрывает по сроку).
                $la = $this->num($a['supplier']['lead_time_days'] ?? 0);
                $lb = $this->num($b['supplier']['lead_time_days'] ?? 0);
                if ($la !== $lb) return $la <=> $lb;
            }
            $pa = $this->num($a['supplier']['priority'] ?? 9999, 9999);
            $pb = $this->num($b['supplier']['priority'] ?? 9999, 9999);
            if ($pa !== $pb) return $pa <=> $pb;
            if ($mode === 'auto_fastest') {
                $la = $this->num($a['supplier']['lead_time_days'] ?? 0);
                $lb = $this->num($b['supplier']['lead_time_days'] ?? 0);
                if ($la !== $lb) return $la <=> $lb;
                return $this->num($a['costs']['manager_price'] ?? 0) <=> $this->num($b['costs']['manager_price'] ?? 0);
            }
            $ca = $this->num($a['costs']['manager_price'] ?? 0);
            $cb = $this->num($b['costs']['manager_price'] ?? 0);
            if ($ca !== $cb) return $ca <=> $cb;
            return $this->num($a['supplier']['lead_time_days'] ?? 0) <=> $this->num($b['supplier']['lead_time_days'] ?? 0);
        });
        return $results;
    }

    /** @param array<string,mixed> $params @return array<string,mixed> */
    private function normalizeParams(array $params): array
    {
        $services = is_array($params['services'] ?? null) ? $params['services'] : [];
        return [
            'supplierMode' => (string)($params['supplierMode'] ?? ($params['supplier_mode'] ?? 'auto_cheapest')),
            'supplierId' => (string)($params['supplierId'] ?? ($params['supplier_id'] ?? '')),
            'materialTypeId' => (string)($params['materialTypeId'] ?? ($params['material_id'] ?? '')),
            'qualityId' => (string)($params['qualityId'] ?? ($params['quality_id'] ?? '')),
            'widthMm' => $this->num($params['widthMm'] ?? ($params['width_mm'] ?? 0)),
            'heightMm' => $this->num($params['heightMm'] ?? ($params['height_mm'] ?? 0)),
            'quantity' => max(1, (int)floor($this->num($params['quantity'] ?? 1, 1))),
            'customMarkupPercent' => $this->normalizeCustomMarkupPercent($params['customMarkupPercent'] ?? ($params['custom_markup_percent'] ?? null)),
            'services' => $services,
            'extraServices' => array_values(array_map('strval', is_array($params['extraServices'] ?? null) ? $params['extraServices'] : [])),
            'extraModule' => (string)($params['extraModule'] ?? ''),
        ];
    }

    public function normalizeCustomMarkupPercent(mixed $value): ?float
    {
        $slider = is_array($this->calculationConfig()['markup_slider'] ?? null) ? $this->calculationConfig()['markup_slider'] : [];
        return MarkupPolicy::manualPercent($value, $this->num($slider['min'] ?? 0), $this->num($slider['max'] ?? 150, 150));
    }

    /** @return array{top:bool,right:bool,bottom:bool,left:bool} */
    private function normalizeSides(mixed $sides): array
    {
        $out = ['top' => false, 'right' => false, 'bottom' => false, 'left' => false];
        if (!is_array($sides)) return $out;
        foreach ($sides as $side) if (is_string($side) && array_key_exists($side, $out)) $out[$side] = true;
        return $out;
    }

    /** @param array<mixed> $widths */
    private function minRollWidth(array $widths, float $required): ?float
    {
        $widths = array_map('floatval', $widths); sort($widths, SORT_NUMERIC);
        foreach ($widths as $width) if ($required <= $width) return $width;
        return null;
    }

    private function sideLuvers(float $length, float $step, float $edge): int
    {
        $work = $length - $edge * 2;
        return $work <= 0 ? 0 : (int)floor($work / $step) + 1;
    }

    /** Себестоимость округляется вверх до шага (cost_round_step). */
    public static function roundUp(float $value, float $step): float
    {
        $step = $step ?: 1.0;
        return ceil($value / $step) * $step;
    }

    private function roundNearest(float $value, float $step): float
    {
        $step = $step ?: 1.0;
        return round(($value + 1e-9) / $step, 0, PHP_ROUND_HALF_UP) * $step;
    }

    /** Число из прайса: int, float или числовая строка; иначе $fallback. */
    public static function num(mixed $value, float $fallback = 0.0): float
    {
        if (is_int($value) || is_float($value)) return (float)$value;
        if (is_string($value) && is_numeric($value)) return (float)$value;
        return $fallback;
    }
}
