<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use RuntimeException;
use CalcV2\Calculation\MarkupPolicy;

require_once __DIR__ . '/../MarkupPolicy.php';

require_once __DIR__ . '/ProductionTimes.php';
require_once __DIR__ . '/PrintTiers.php';

final class CalendarCalculator
{
    /** @var array<string,mixed> */
    private array $config;

    /** @param array<string,mixed> $config */
    public function __construct(array $config)
    {
        $this->config = $config;
    }

    /** @return array<string,mixed> */
    public function meta(): array
    {
        $calendar = $this->calendarConfig();
        $quarterly = (array)($calendar['miniQuarterly'] ?? []);
        $mini3 = (array)($calendar['miniThreeInOne'] ?? []);
        $flip = (array)($calendar['flipA3'] ?? []);

        $papers = array_values(array_map('strval', array_keys((array)($this->config['PAPER_TYPES'] ?? []))));
        $printTypes = [];
        foreach (array_keys((array)($this->config['PRINT_PRICES'] ?? [])) as $type) {
            if ((string)$type !== '0+0') $printTypes[(string)$type] = true;
        }
        foreach (array_keys((array)($this->config['PRINT_COEFFICIENTS'] ?? [])) as $type) {
            if ((string)$type !== '0+0') $printTypes[(string)$type] = true;
        }

        $laminations = [];
        foreach ($this->postProcessing() as $name => $row) {
            if (($row['group'] ?? null) !== 'lamination') continue;
            if (!$this->supportsCalendarOrSheet($row)) continue;
            $laminations[] = ['id' => (string)$name, 'label' => (string)$name];
        }

        $logistics = [];
        foreach ($this->logistics() as $name => $row) {
            if (!$this->supportsCalendarOrSheet($row)) continue;
            $logistics[] = ['id' => (string)$name, 'label' => (string)$name];
        }

        $qBlock = (array)($quarterly['individualBlocks'] ?? []);
        $mBlock = (array)($mini3['individualBlocks'] ?? []);
        $qAllowed = array_values(array_filter(array_map('strval', (array)($qBlock['allowedPaperTypes'] ?? [])), fn(string $name): bool => array_key_exists($name, (array)($this->config['PAPER_TYPES'] ?? []))));
        $mAllowed = array_values(array_filter(array_map('strval', (array)($mBlock['allowedPaperTypes'] ?? [])), fn(string $name): bool => array_key_exists($name, (array)($this->config['PAPER_TYPES'] ?? []))));

        return [
            'module' => 'calendar',
            'title' => 'Календари',
            'product_types' => [
                [
                    'id' => 'mini-quarterly-3-blocks',
                    'label' => (string)($quarterly['title'] ?? 'Квартальный календарь Мини — 3 блока'),
                    'hint' => '3 календарных блока по 297×145 мм',
                ],
                [
                    'id' => 'mini-3-in-1',
                    'label' => (string)($mini3['title'] ?? 'Календарь Мини 3 в одном'),
                    'hint' => '1 блок на 12 страниц 297×207 мм',
                ],
                [
                    'id' => 'flip-a3-rigel',
                    'label' => (string)($flip['title'] ?? 'Перекидной календарь А3 с ригелем'),
                    'hint' => 'А3, 12 месяцев, обложка опционально',
                ],
            ],
            'papers' => $papers,
            'print_types' => array_values(array_keys($printTypes)),
            'laminations' => $laminations,
            'logistics' => $logistics,
            'specs' => [
                'quarterly' => [
                    'header' => $this->publicDimensions((array)($quarterly['header'] ?? ['width'=>210,'height'=>297])),
                    'ad_fields' => array_map(fn($x) => [
                        'name' => (string)($x['name'] ?? ''),
                        'width' => (int)($x['width'] ?? 0),
                        'height' => (int)($x['height'] ?? 0),
                    ], (array)($quarterly['adFields'] ?? [])),
                    'blank_backing' => $this->publicDimensions((array)($quarterly['blankBacking'] ?? ['width'=>155,'height'=>297])),
                    'standard_blocks' => [
                        'purchase_step' => max(1, (int)($quarterly['standardBlocks']['purchaseStep'] ?? 50)),
                        'blocks_per_set' => max(1, (int)($quarterly['standardBlocks']['blocksPerSet'] ?? 3)),
                    ],
                    'individual_blocks' => [
                        'width' => (int)($qBlock['width'] ?? 297),
                        'height' => (int)($qBlock['height'] ?? 145),
                        'blocks_per_calendar' => max(1, (int)($qBlock['blocksPerCalendar'] ?? 3)),
                        'pages_per_block' => max(1, (int)($qBlock['sheetsPerBlock'] ?? 12)),
                        'allowed_papers' => $qAllowed,
                        'pieces_by_background' => [
                            'white' => max(1, (int)($qBlock['piecesPerSheetByBackground']['white'] ?? 3)),
                            'filled' => max(1, (int)($qBlock['piecesPerSheetByBackground']['filled'] ?? 2)),
                        ],
                    ],
                    'components' => [
                        'cursor_per_calendar' => max(1, (int)($quarterly['components']['cursor']['quantityPerCalendar'] ?? 1)),
                        'spring_per_calendar' => max(1, (int)($quarterly['components']['spring']['quantityPerCalendar'] ?? 3)),
                    ],
                ],
                'mini3' => [
                    'header' => $this->publicDimensions((array)($mini3['header'] ?? ['width'=>210,'height'=>297])),
                    'backing' => [
                        'ad' => $this->publicDimensions((array)($mini3['backing']['ad'] ?? ['width'=>297,'height'=>265])),
                        'blank' => $this->publicDimensions((array)($mini3['backing']['blank'] ?? ['width'=>297,'height'=>210])),
                    ],
                    'standard_blocks' => [
                        'purchase_step' => max(1, (int)($mini3['standardBlocks']['purchaseStep'] ?? 50)),
                        'pages_per_set' => max(1, (int)($mini3['standardBlocks']['pagesPerSet'] ?? 12)),
                    ],
                    'individual_blocks' => [
                        'width' => (int)($mBlock['width'] ?? 297),
                        'height' => (int)($mBlock['height'] ?? 207),
                        'pages_per_calendar' => max(1, (int)($mBlock['pagesPerCalendar'] ?? 12)),
                        'pieces_per_sheet' => max(1, (int)($mBlock['piecesPerSheet'] ?? 2)),
                        'allowed_papers' => $mAllowed,
                    ],
                    'components' => [
                        'cursor_per_calendar' => max(1, (int)($mini3['components']['cursor']['quantityPerCalendar'] ?? 1)),
                        'spring_per_calendar' => max(1, (int)($mini3['components']['spring']['quantityPerCalendar'] ?? 1)),
                        'eyelet_per_calendar' => max(1, (int)($mini3['components']['eyelet']['quantityPerCalendar'] ?? 1)),
                    ],
                ],
                'flip_a3' => [
                    'width' => (int)($flip['width'] ?? 297),
                    'height' => (int)($flip['height'] ?? 420),
                    'block_sheets_per_calendar' => max(1, (int)($flip['blockSheetsPerCalendar'] ?? 12)),
                    'cover_sheets_per_calendar' => max(1, (int)($flip['coverSheetsPerCalendar'] ?? 1)),
                    'print_type' => (string)($flip['printType'] ?? '4+0'),
                    'components' => [
                        'spring_per_calendar' => max(1, (int)($flip['components']['spring']['quantityPerCalendar'] ?? 1)),
                        'rigel_per_calendar' => max(1, (int)($flip['components']['rigel']['quantityPerCalendar'] ?? 1)),
                    ],
                ],
            ],
            'defaults' => [
                'product_type' => 'mini-quarterly-3-blocks',
                'quantity' => 50,
                'paper' => in_array('Мелованная 300г', $papers, true) ? 'Мелованная 300г' : ($papers[0] ?? ''),
                'quarterly_block_paper' => in_array('Мелованная 115г', $qAllowed, true) ? 'Мелованная 115г' : ($qAllowed[0] ?? ''),
                'mini3_block_paper' => in_array('Мелованная 150г', $mAllowed, true) ? 'Мелованная 150г' : ($mAllowed[0] ?? ''),
                'flip_block_paper' => in_array('Мелованная 150г', $papers, true) ? 'Мелованная 150г' : ($papers[0] ?? ''),
                'flip_cover_paper' => in_array('Мелованная 300г', $papers, true) ? 'Мелованная 300г' : ($papers[0] ?? ''),
                'print_type' => '4+0',
            ],
        ];
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(array $input, bool $isAdmin = false): array
    {
        $common = $this->normalizeCommon($input, $isAdmin);
        $calc = match ($common['product_type']) {
            'mini-quarterly-3-blocks' => $this->calculateQuarterly($input, $common),
            'mini-3-in-1' => $this->calculateMiniThreeInOne($input, $common),
            'flip-a3-rigel' => $this->calculateFlipA3($input, $common),
            default => throw new RuntimeException('Неизвестный тип календаря.'),
        };
        return $this->finalize($calc, $common, $isAdmin);
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    private function normalizeCommon(array $input, bool $isAdmin): array
    {
        $type = trim((string)($input['product_type'] ?? 'mini-quarterly-3-blocks'));
        if (!in_array($type, ['mini-quarterly-3-blocks','mini-3-in-1','flip-a3-rigel'], true)) {
            throw new RuntimeException('Выберите корректный тип календаря.');
        }
        $quantity = (int)($input['quantity'] ?? 0);
        if ($quantity < 1 || $quantity > 100000) {
            throw new RuntimeException('Тираж должен быть от 1 до 100000 шт.');
        }
        $logistics = $this->normalizeLogistics($input['logistics'] ?? []);
        // Менеджер не может отключить сборку через подмену запроса.
        $assembly = $isAdmin ? filter_var($input['assembly_enabled'] ?? true, FILTER_VALIDATE_BOOL) : true;
        $markup = null;
        if ($isAdmin && isset($input['main_markup_percentage']) && $input['main_markup_percentage'] !== '') {
            $markup = MarkupPolicy::manualPercent($input['main_markup_percentage']);
        }
        return [
            'product_type' => $type,
            'quantity' => $quantity,
            'logistics' => $logistics,
            'assembly_enabled' => $assembly,
            'main_markup_percentage' => $markup,
        ];
    }

    /** @param array<string,mixed> $input @param array<string,mixed> $common @return array<string,mixed> */
    private function calculateQuarterly(array $input, array $common): array
    {
        $cfg = (array)($this->calendarConfig()['miniQuarterly'] ?? []);
        $headerCfg = (array)($cfg['header'] ?? ['width'=>210,'height'=>297]);
        $adFields = (array)($cfg['adFields'] ?? []);
        if (!$adFields) {
            $adFields = [
                ['name'=>'Рекламное поле 1','width'=>210,'height'=>297],
                ['name'=>'Рекламное поле 2','width'=>210,'height'=>297],
                ['name'=>'Рекламное поле 3','width'=>200,'height'=>297],
            ];
        }
        $blankCfg = (array)($cfg['blankBacking'] ?? ['width'=>155,'height'=>297]);
        $standardCfg = (array)($cfg['standardBlocks'] ?? []);
        $individualCfg = (array)($cfg['individualBlocks'] ?? []);
        $components = (array)($cfg['components'] ?? []);
        $q = (int)$common['quantity'];

        $headerPaper = $this->requirePaper($input['header_paper'] ?? '');
        $headerPrint = $this->requirePrintType($input['header_print'] ?? '4+0', false);
        $headerLam = $this->normalizeLamination($input['header_lamination'] ?? '');

        $printed = [];
        $printed[] = $this->printedPart('Шапка', (int)($headerCfg['width'] ?? 210), (int)($headerCfg['height'] ?? 297), $q, $headerPaper, $headerPrint, $headerLam, true);

        $rawPanels = $input['panels'] ?? [];
        if (!is_array($rawPanels) || count($rawPanels) !== 3) {
            throw new RuntimeException('Для квартального календаря должно быть 3 подложки.');
        }
        $publicPanels = [];
        foreach (array_values($rawPanels) as $i => $panelRaw) {
            if (!is_array($panelRaw)) throw new RuntimeException('Некорректные параметры подложки.');
            $mode = (string)($panelRaw['mode'] ?? 'ad');
            if (!in_array($mode, ['ad','blank'], true)) throw new RuntimeException('Некорректный тип подложки.');
            $paper = $this->requirePaper($panelRaw['paper'] ?? '');
            $ad = (array)($adFields[$i] ?? ['name'=>'Рекламное поле '.($i+1),'width'=>$i===2?200:210,'height'=>297]);
            if ($mode === 'ad') {
                $print = $this->requirePrintType($panelRaw['print'] ?? '4+0', false);
                $lam = $this->normalizeLamination($panelRaw['lamination'] ?? '');
                $printed[] = $this->printedPart((string)($ad['name'] ?? 'Рекламное поле '.($i+1)), (int)($ad['width'] ?? ($i===2?200:210)), (int)($ad['height'] ?? 297), $q, $paper, $print, $lam, true);
                $publicPanels[] = ['mode'=>'ad','paper'=>$paper,'print'=>$print,'lamination'=>$lam,'width'=>(int)($ad['width'] ?? 0),'height'=>(int)($ad['height'] ?? 0)];
            } else {
                $printed[] = $this->printedPart('Пустая подложка '.($i+1), (int)($blankCfg['width'] ?? 155), (int)($blankCfg['height'] ?? 297), $q, $paper, '0+0', '', false);
                $publicPanels[] = ['mode'=>'blank','paper'=>$paper,'print'=>'0+0','lamination'=>'','width'=>(int)($blankCfg['width'] ?? 155),'height'=>(int)($blankCfg['height'] ?? 297)];
            }
        }

        $blockType = (string)($input['block_type'] ?? 'standard');
        if (!in_array($blockType, ['standard','individual'], true)) throw new RuntimeException('Некорректный тип календарных блоков.');
        $standardBlocks = null;
        $standardBase = 0.0;
        $standardMarkup = 0.0;
        $blocksUsedForAssembly = 0.0;
        $blocksPublic = ['type'=>$blockType];

        if ($blockType === 'standard') {
            $stock = max(0, (int)($input['block_stock'] ?? 0));
            $mode = $this->normalizePricingMode($input['block_pricing_mode'] ?? 'usage');
            $standardBlocks = $this->standardBlocks($q, $stock, $mode, $standardCfg);
            $standardBase = (float)$standardBlocks['base_cost'];
            $standardMarkup = (float)$standardBlocks['markup'];
            $blocksUsedForAssembly = (float)$standardBlocks['used_cost_for_assembly'];
            $blocksPublic += ['pricing_mode'=>$mode,'stock'=>$stock];
        } else {
            $paper = $this->requireAllowedPaper($input['block_paper'] ?? '', (array)($individualCfg['allowedPaperTypes'] ?? []));
            $background = (string)($input['block_background'] ?? 'white');
            if (!in_array($background, ['white','filled'], true)) throw new RuntimeException('Выберите корректный фон индивидуальных блоков.');
            $pieces = max(1, (int)($individualCfg['piecesPerSheetByBackground'][$background] ?? ($background === 'white' ? 3 : 2)));
            $blocksPerCalendar = max(1, (int)($individualCfg['blocksPerCalendar'] ?? 3));
            $pagesPerBlock = max(1, (int)($individualCfg['sheetsPerBlock'] ?? 12));
            $pageCount = $q * $blocksPerCalendar * $pagesPerBlock;
            $printed[] = $this->printedPart(
                'Индивидуальные календарные блоки',
                (int)($individualCfg['width'] ?? 297),
                (int)($individualCfg['height'] ?? 145),
                $pageCount,
                $paper,
                (string)($individualCfg['printType'] ?? '4+0'),
                '',
                true,
                $pieces,
                ($background === 'white' ? 'белый фон' : 'фон с заливкой') . ": {$pieces} стр. на SRA3"
            );
            $blocksPublic += [
                'paper'=>$paper,
                'background'=>$background,
                'pages_per_calendar'=>$blocksPerCalendar*$pagesPerBlock,
                'pieces_per_sheet'=>$pieces,
            ];
        }

        $this->applyGroupedPrintPricing($printed);
        [$paperCost,$printCost,$laminationCost,$printedProduction] = $this->printedTotals($printed);

        $cursorCfg = (array)($components['cursor'] ?? []);
        $cursorQty = max(1, (int)($cursorCfg['quantityPerCalendar'] ?? 1));
        $cursorUnit = max(0.0, (float)($cursorCfg['price'] ?? 0));
        $cursorTotal = $cursorUnit * $cursorQty * $q;

        $springCfg = (array)($components['spring'] ?? []);
        $springQty = max(1, (int)($springCfg['quantityPerCalendar'] ?? 3));
        $springUnit = max(0.0, (float)($springCfg['cost'] ?? 0));
        $springBase = $springUnit * $springQty * $q;
        $springRate = max(0.0, (float)($springCfg['markup'] ?? 0.5));
        $springMarkup = $springBase * $springRate;

        $hangerType = (string)($input['hanger_type'] ?? 'none');
        if (!in_array($hangerType, ['none','eyelet','rigel'], true)) throw new RuntimeException('Некорректный тип подвеса.');
        $hangerBase = 0.0;
        $hangerMarkup = 0.0;
        $hangerPrepriced = 0.0;
        $hangerLabel = 'Без подвеса';
        $hangerDescription = '';
        if ($hangerType === 'eyelet') {
            $c = (array)($components['eyelet'] ?? []);
            $qty = max(1, (int)($c['quantityPerCalendar'] ?? 1));
            $unit = max(0.0, (float)($c['cost'] ?? 0));
            $rate = max(0.0, (float)($c['markup'] ?? 0.5));
            $hangerBase = $unit * $qty * $q;
            $hangerMarkup = $hangerBase * $rate;
            $hangerLabel = 'Люверс';
            $hangerDescription = "{$q} календ. × {$qty} шт. × {$unit} ₽; наценка ".($rate*100).'%';
        } elseif ($hangerType === 'rigel') {
            $c = (array)($components['rigel'] ?? []);
            $qty = max(1, (int)($c['quantityPerCalendar'] ?? 1));
            $unit = max(0.0, (float)($c['price'] ?? 0));
            $hangerPrepriced = $unit * $qty * $q;
            $hangerLabel = 'Ригель';
            $hangerDescription = "{$q} календ. × {$qty} шт.; продажная цена задана в конфигурации";
        }

        $prepriced = $cursorTotal + $hangerPrepriced;
        $fixedBase = $springBase + $hangerBase;
        $fixedMarkup = $springMarkup + $hangerMarkup;
        $assemblyBase = $printedProduction + $blocksUsedForAssembly + $cursorTotal + $springBase + $hangerBase + $hangerPrepriced;
        $assemblyCharge = $common['assembly_enabled'] ? $assemblyBase * $this->assemblyRate() : 0.0;
        [$logisticsItems,$logisticsCost] = $this->logisticsItems($common['logistics'], $q);
        $totalCost = $printedProduction + $standardBase + $prepriced + $fixedBase + $logisticsCost;

        $breakdown = $this->printedBreakdown($printed);
        if ($standardBlocks !== null) {
            $breakdown[] = $this->breakdown('Календарные блоки','Готовый комплект из 3 блоков — себестоимость',$this->standardBlocksDescription($standardBlocks,$q),$standardBase,'cost');
            $breakdown[] = $this->breakdown('Наценка','Готовые календарные блоки',$this->rateDescription((float)$standardBlocks['markup_rate']),$standardMarkup,'markup');
        }
        $breakdown[] = $this->breakdown('Комплектующие','Курсор',"{$q} календ. × {$cursorQty} шт.; продажная цена задана в конфигурации",$cursorTotal,'cost');
        $breakdown[] = $this->breakdown('Комплектующие','Пружины',"{$q} календ. × {$springQty} шт. × {$springUnit} ₽",$springBase,'cost');
        $breakdown[] = $this->breakdown('Наценка','Наценка на пружины',$this->rateDescription($springRate),$springMarkup,'markup');
        if ($hangerType === 'eyelet') {
            $breakdown[] = $this->breakdown('Комплектующие',$hangerLabel,$hangerDescription,$hangerBase,'cost');
            $breakdown[] = $this->breakdown('Наценка','Наценка на люверс',$this->rateDescription($hangerBase > 0 ? $hangerMarkup/$hangerBase : 0),$hangerMarkup,'markup');
        } elseif ($hangerType === 'rigel') {
            $breakdown[] = $this->breakdown('Комплектующие',$hangerLabel,$hangerDescription,$hangerPrepriced,'cost');
        }
        $this->appendAssemblyAndLogistics($breakdown,$common,$assemblyBase,$assemblyCharge,$logisticsItems);

        return [
            'product_label' => (string)($cfg['title'] ?? 'Квартальный календарь Мини — 3 блока'),
            'selection' => [
                'header' => ['paper'=>$headerPaper,'print'=>$headerPrint,'lamination'=>$headerLam,'width'=>(int)($headerCfg['width']??210),'height'=>(int)($headerCfg['height']??297)],
                'panels' => $publicPanels,
                'blocks' => $blocksPublic,
                'hanger_type' => $hangerType,
                'hanger_label' => $hangerLabel,
                'assembly_enabled' => (bool)$common['assembly_enabled'],
                'logistics' => $common['logistics'],
            ],
            'printed_parts' => $printed,
            'paper_cost'=>$paperCost,'print_cost'=>$printCost,'lamination_cost'=>$laminationCost,'printed_production_cost'=>$printedProduction,
            'standard_blocks'=>$standardBlocks,'standard_blocks_base_cost'=>$standardBase,'standard_blocks_markup'=>$standardMarkup,
            'prepriced_components_price'=>$prepriced,'fixed_markup_base_cost'=>$fixedBase,'fixed_components_markup'=>$fixedMarkup,
            'assembly_base'=>$assemblyBase,'assembly_charge'=>$assemblyCharge,
            'logistics_items'=>$logisticsItems,'logistics_cost'=>$logisticsCost,'total_cost'=>$totalCost,'breakdown'=>$breakdown,
        ];
    }

    /** @param array<string,mixed> $input @param array<string,mixed> $common @return array<string,mixed> */
    private function calculateMiniThreeInOne(array $input, array $common): array
    {
        $cfg = (array)($this->calendarConfig()['miniThreeInOne'] ?? []);
        $headerCfg = (array)($cfg['header'] ?? ['width'=>210,'height'=>297]);
        $backingCfg = (array)($cfg['backing'] ?? []);
        $standardCfg = (array)($cfg['standardBlocks'] ?? []);
        $individualCfg = (array)($cfg['individualBlocks'] ?? []);
        $components = (array)($cfg['components'] ?? []);
        $q = (int)$common['quantity'];

        $headerPaper = $this->requirePaper($input['header_paper'] ?? '');
        $headerPrint = $this->requirePrintType($input['header_print'] ?? '4+0', false);
        $headerLam = $this->normalizeLamination($input['header_lamination'] ?? '');
        $printed = [$this->printedPart('Шапка',(int)($headerCfg['width']??210),(int)($headerCfg['height']??297),$q,$headerPaper,$headerPrint,$headerLam,true)];

        $backingMode = (string)($input['backing_mode'] ?? 'ad');
        if (!in_array($backingMode,['ad','blank'],true)) throw new RuntimeException('Некорректный тип подложки.');
        $backingPaper = $this->requirePaper($input['backing_paper'] ?? '');
        if ($backingMode === 'ad') {
            $dims = (array)($backingCfg['ad'] ?? ['width'=>297,'height'=>265]);
            $backingPrint = $this->requirePrintType($input['backing_print'] ?? '4+0', false);
            $backingLam = $this->normalizeLamination($input['backing_lamination'] ?? '');
            $printed[] = $this->printedPart('Подложка с рекламой',(int)($dims['width']??297),(int)($dims['height']??265),$q,$backingPaper,$backingPrint,$backingLam,true);
        } else {
            $dims = (array)($backingCfg['blank'] ?? ['width'=>297,'height'=>210]);
            $backingPrint = '0+0';
            $backingLam = '';
            $printed[] = $this->printedPart('Пустая подложка',(int)($dims['width']??297),(int)($dims['height']??210),$q,$backingPaper,'0+0','',false);
        }

        $blockType = (string)($input['block_type'] ?? 'standard');
        if (!in_array($blockType,['standard','individual'],true)) throw new RuntimeException('Некорректный тип календарного блока.');
        $standardBlocks = null; $standardBase=0.0; $standardMarkup=0.0; $blocksUsed=0.0;
        $blocksPublic = ['type'=>$blockType];
        if ($blockType === 'standard') {
            $stock = max(0,(int)($input['block_stock'] ?? 0));
            $mode = $this->normalizePricingMode($input['block_pricing_mode'] ?? 'usage');
            $standardBlocks = $this->standardBlocks($q,$stock,$mode,$standardCfg);
            $standardBase = (float)$standardBlocks['base_cost'];
            $standardMarkup = (float)$standardBlocks['markup'];
            $blocksUsed = (float)$standardBlocks['used_cost_for_assembly'];
            $blocksPublic += ['pricing_mode'=>$mode,'stock'=>$stock];
        } else {
            $paper = $this->requireAllowedPaper($input['block_paper'] ?? '',(array)($individualCfg['allowedPaperTypes'] ?? []));
            $pages = max(1,(int)($individualCfg['pagesPerCalendar'] ?? 12));
            $pieces = max(1,(int)($individualCfg['piecesPerSheet'] ?? 2));
            $printed[] = $this->printedPart('Индивидуальный календарный блок',(int)($individualCfg['width']??297),(int)($individualCfg['height']??207),$q*$pages,$paper,(string)($individualCfg['printType']??'4+0'),'',true,$pieces,"{$pages} страниц на календарь; {$pieces} стр. на SRA3");
            $blocksPublic += ['paper'=>$paper,'pages_per_calendar'=>$pages,'pieces_per_sheet'=>$pieces];
        }

        $this->applyGroupedPrintPricing($printed);
        [$paperCost,$printCost,$laminationCost,$printedProduction] = $this->printedTotals($printed);

        $cursorEnabled = (bool)($input['cursor_enabled'] ?? false);
        $cursorCfg=(array)($components['cursor']??[]); $cursorQty=max(1,(int)($cursorCfg['quantityPerCalendar']??1)); $cursorUnit=max(0.0,(float)($cursorCfg['price']??0));
        $cursorTotal=$cursorEnabled?$cursorUnit*$cursorQty*$q:0.0;
        $springCfg=(array)($components['spring']??[]); $springQty=max(1,(int)($springCfg['quantityPerCalendar']??1)); $springUnit=max(0.0,(float)($springCfg['cost']??0)); $springRate=max(0.0,(float)($springCfg['markup']??0.5)); $springBase=$springUnit*$springQty*$q; $springMarkup=$springBase*$springRate;
        $eyeCfg=(array)($components['eyelet']??[]); $eyeQty=max(1,(int)($eyeCfg['quantityPerCalendar']??1)); $eyeUnit=max(0.0,(float)($eyeCfg['cost']??0)); $eyeRate=max(0.0,(float)($eyeCfg['markup']??0.5)); $eyeBase=$eyeUnit*$eyeQty*$q; $eyeMarkup=$eyeBase*$eyeRate;

        $prepriced=$cursorTotal; $fixedBase=$springBase+$eyeBase; $fixedMarkup=$springMarkup+$eyeMarkup;
        $assemblyBase=$printedProduction+$blocksUsed+$cursorTotal+$springBase+$eyeBase;
        $assemblyCharge=$common['assembly_enabled']?$assemblyBase*$this->assemblyRate():0.0;
        [$logisticsItems,$logisticsCost]=$this->logisticsItems($common['logistics'],$q);
        $totalCost=$printedProduction+$standardBase+$prepriced+$fixedBase+$logisticsCost;

        $breakdown=$this->printedBreakdown($printed);
        if ($standardBlocks!==null) {
            $breakdown[]=$this->breakdown('Календарный блок','Готовый блок на 12 страниц — себестоимость',$this->standardBlocksDescription($standardBlocks,$q),$standardBase,'cost');
            $breakdown[]=$this->breakdown('Наценка','Наценка готового блока',$this->rateDescription((float)$standardBlocks['markup_rate']),$standardMarkup,'markup');
        }
        if ($cursorEnabled) $breakdown[]=$this->breakdown('Комплектующие','Курсор',"{$q} календ. × {$cursorQty} шт.; продажная цена задана в конфигурации",$cursorTotal,'cost');
        $breakdown[]=$this->breakdown('Комплектующие','Пружина',"{$q} календ. × {$springQty} шт. × {$springUnit} ₽",$springBase,'cost');
        $breakdown[]=$this->breakdown('Наценка','Наценка на пружину',$this->rateDescription($springRate),$springMarkup,'markup');
        $breakdown[]=$this->breakdown('Комплектующие','Люверс',"{$q} календ. × {$eyeQty} шт. × {$eyeUnit} ₽",$eyeBase,'cost');
        $breakdown[]=$this->breakdown('Наценка','Наценка на люверс',$this->rateDescription($eyeRate),$eyeMarkup,'markup');
        $this->appendAssemblyAndLogistics($breakdown,$common,$assemblyBase,$assemblyCharge,$logisticsItems);

        return [
            'product_label'=>(string)($cfg['title']??'Календарь Мини 3 в одном'),
            'selection'=>[
                'header'=>['paper'=>$headerPaper,'print'=>$headerPrint,'lamination'=>$headerLam,'width'=>(int)($headerCfg['width']??210),'height'=>(int)($headerCfg['height']??297)],
                'backing'=>['mode'=>$backingMode,'paper'=>$backingPaper,'print'=>$backingPrint,'lamination'=>$backingLam,'width'=>(int)($dims['width']??0),'height'=>(int)($dims['height']??0)],
                'blocks'=>$blocksPublic,'cursor_enabled'=>$cursorEnabled,'hanger_label'=>'Люверс','assembly_enabled'=>(bool)$common['assembly_enabled'],'logistics'=>$common['logistics'],
            ],
            'printed_parts'=>$printed,'paper_cost'=>$paperCost,'print_cost'=>$printCost,'lamination_cost'=>$laminationCost,'printed_production_cost'=>$printedProduction,
            'standard_blocks'=>$standardBlocks,'standard_blocks_base_cost'=>$standardBase,'standard_blocks_markup'=>$standardMarkup,
            'prepriced_components_price'=>$prepriced,'fixed_markup_base_cost'=>$fixedBase,'fixed_components_markup'=>$fixedMarkup,
            'assembly_base'=>$assemblyBase,'assembly_charge'=>$assemblyCharge,'logistics_items'=>$logisticsItems,'logistics_cost'=>$logisticsCost,'total_cost'=>$totalCost,'breakdown'=>$breakdown,
        ];
    }

    /** @param array<string,mixed> $input @param array<string,mixed> $common @return array<string,mixed> */
    private function calculateFlipA3(array $input, array $common): array
    {
        $cfg=(array)($this->calendarConfig()['flipA3']??[]); $components=(array)($cfg['components']??[]); $q=(int)$common['quantity'];
        $width=max(1,(int)($cfg['width']??297)); $height=max(1,(int)($cfg['height']??420)); $print=(string)($cfg['printType']??'4+0');
        $blockSheets=max(1,(int)($cfg['blockSheetsPerCalendar']??12)); $coverSheets=max(1,(int)($cfg['coverSheetsPerCalendar']??1));
        $blockPaper=$this->requirePaper($input['block_paper']??'');
        $printed=[$this->printedPart('Блок — 12 месяцев',$width,$height,$q*$blockSheets,$blockPaper,$print,'',true,1,"{$blockSheets} листов А3 на календарь; 1 страница = 1 лист SRA3")];
        $hasCover=(bool)($input['has_cover']??false); $coverPaper=''; $coverLam='';
        if ($hasCover) {
            $coverPaper=$this->requirePaper($input['cover_paper']??''); $coverLam=$this->normalizeLamination($input['cover_lamination']??'');
            $printed[]=$this->printedPart('Обложка',$width,$height,$q*$coverSheets,$coverPaper,$print,$coverLam,true,1,"{$coverSheets} лист А3 на календарь; 1 страница = 1 лист SRA3");
        }
        $this->applyGroupedPrintPricing($printed);
        [$paperCost,$printCost,$laminationCost,$printedProduction]=$this->printedTotals($printed);

        $springCfg=(array)($components['spring']??[]); $springQty=max(1,(int)($springCfg['quantityPerCalendar']??1)); $springUnit=max(0.0,(float)($springCfg['cost']??0)); $springRate=max(0.0,(float)($springCfg['markup']??0.5)); $springBase=$springUnit*$springQty*$q; $springMarkup=$springBase*$springRate;
        $rigelCfg=(array)($components['rigel']??[]); $rigelQty=max(1,(int)($rigelCfg['quantityPerCalendar']??1)); $rigelUnit=max(0.0,(float)($rigelCfg['price']??0)); $rigelTotal=$rigelUnit*$rigelQty*$q;
        $prepriced=$rigelTotal; $fixedBase=$springBase; $fixedMarkup=$springMarkup;
        $assemblyBase=$printedProduction+$springBase+$rigelTotal; $assemblyCharge=$common['assembly_enabled']?$assemblyBase*$this->assemblyRate():0.0;
        [$logisticsItems,$logisticsCost]=$this->logisticsItems($common['logistics'],$q);
        $totalCost=$printedProduction+$springBase+$rigelTotal+$logisticsCost;

        $breakdown=$this->printedBreakdown($printed);
        $breakdown[]=$this->breakdown('Комплектующие','Пружина А3',"{$q} календ. × {$springQty} шт. × {$springUnit} ₽",$springBase,'cost');
        $breakdown[]=$this->breakdown('Наценка','Наценка на пружину А3',$this->rateDescription($springRate),$springMarkup,'markup');
        $breakdown[]=$this->breakdown('Комплектующие','Ригель А3',"{$q} календ. × {$rigelQty} шт.; продажная цена задана в конфигурации",$rigelTotal,'cost');
        $this->appendAssemblyAndLogistics($breakdown,$common,$assemblyBase,$assemblyCharge,$logisticsItems);

        return [
            'product_label'=>(string)($cfg['title']??'Перекидной календарь А3 с ригелем'),
            'selection'=>[
                'format'=>['width'=>$width,'height'=>$height], 'print_type'=>$print,'block_paper'=>$blockPaper,'block_sheets_per_calendar'=>$blockSheets,
                'has_cover'=>$hasCover,'cover_paper'=>$coverPaper,'cover_lamination'=>$coverLam,'hanger_label'=>'Ригель','assembly_enabled'=>(bool)$common['assembly_enabled'],'logistics'=>$common['logistics'],
            ],
            'printed_parts'=>$printed,'paper_cost'=>$paperCost,'print_cost'=>$printCost,'lamination_cost'=>$laminationCost,'printed_production_cost'=>$printedProduction,
            'standard_blocks'=>null,'standard_blocks_base_cost'=>0.0,'standard_blocks_markup'=>0.0,
            'prepriced_components_price'=>$prepriced,'fixed_markup_base_cost'=>$fixedBase,'fixed_components_markup'=>$fixedMarkup,
            'assembly_base'=>$assemblyBase,'assembly_charge'=>$assemblyCharge,'logistics_items'=>$logisticsItems,'logistics_cost'=>$logisticsCost,'total_cost'=>$totalCost,'breakdown'=>$breakdown,
        ];
    }

    /** @param array<string,mixed> $calc @param array<string,mixed> $common @return array<string,mixed> */
    private function finalize(array $calc, array $common, bool $isAdmin): array
    {
        $printTierDiscount=0.0;
        foreach ((array)$calc['printed_parts'] as $part) { $printTierDiscount+=max(0.0,(float)$part['print_cost']-(float)($part['print_billed_cost']??$part['print_cost'])); }
        $markupBase=max(0.0,(float)$calc['printed_production_cost']-$printTierDiscount);
        $defaultRate=$this->markupRate($markupBase);
        $appliedRate=$isAdmin && $common['main_markup_percentage']!==null ? max(0.0,(float)$common['main_markup_percentage']/100) : $defaultRate;
        $mainMarkup=$markupBase*$appliedRate;
        $fixedCost=max(0.0,(float)$calc['standard_blocks_base_cost'])+max(0.0,(float)$calc['prepriced_components_price'])+max(0.0,(float)$calc['fixed_markup_base_cost'])+max(0.0,(float)$calc['logistics_cost']);
        $fixedMarkup=max(0.0,(float)$calc['standard_blocks_markup'])+max(0.0,(float)$calc['fixed_components_markup'])+max(0.0,(float)$calc['assembly_charge']);
        $raw=$markupBase+$mainMarkup+$fixedCost+$fixedMarkup;
        $selling=$this->roundUp($raw,50.0); $rounding=$selling-$raw;
        $taxRate=max(0.0,(float)($this->config['TAX_RATE']??0)); $tax=$selling*$taxRate;
        $totalCost=max(0.0,(float)$calc['total_cost']); $profit=$selling-$tax-$totalCost;
        $q=(int)$common['quantity']; $unitBase=max(0.0,$selling-(float)$calc['logistics_cost']); $unit=$q>0?$unitBase/$q:0.0;
        $productionTime=ProductionTimes::calculate($this->config, 'calendar', $q,(array)$calc['printed_parts']);

        $result=[
            'module'=>'calendar','title'=>(string)$calc['product_label'],'product_type'=>$common['product_type'],'quantity'=>$q,
            'selection'=>$calc['selection'],'production_time'=>$productionTime,
            'selling_price'=>$this->money($selling),'price_per_piece'=>$this->money($unit),
        ];

        if ($isAdmin) {
            $result['admin']=[
                'printed_parts'=>array_map(fn(array $p):array=>[
                    'name'=>$p['name'],'width'=>$p['width'],'height'=>$p['height'],'paper'=>$p['paper'],'print_type'=>$p['print_type'],'lamination'=>$p['lamination'],
                    'items'=>$p['quantity'],'pieces_per_sheet'=>$p['pieces_per_sheet'],'sheets'=>$p['sheets'],'paper_cost'=>$this->money((float)$p['paper_cost']),
                    'print_cost'=>$this->money((float)$p['print_cost']),'lamination_cost'=>$this->money((float)$p['lamination_cost']),'total'=>$this->money((float)$p['total']),
                    'print_group_sheets'=>$p['print_group_sheets'],'print_price_per_sheet'=>$this->money((float)$p['print_price_per_sheet']),'print_range_key'=>$p['print_range_key'],'layout_note'=>$p['layout_note'],
                ],(array)$calc['printed_parts']),
                'standard_blocks'=>$calc['standard_blocks'],
                'breakdown'=>array_map(fn(array $x):array=>[
                    'category'=>$x['category'],'name'=>$x['name'],'description'=>$x['description'],'kind'=>$x['kind'],'amount'=>$this->money((float)$x['amount'])
                ],(array)$calc['breakdown']),
                'cost'=>[
                    'paper'=>$this->money((float)$calc['paper_cost']),'print'=>$this->money((float)$calc['print_cost']),'lamination'=>$this->money((float)$calc['lamination_cost']),
                    'printed_production'=>$this->money((float)$calc['printed_production_cost']),'standard_blocks'=>$this->money((float)$calc['standard_blocks_base_cost']),
                    'prepriced_components'=>$this->money((float)$calc['prepriced_components_price']),'markup_components_base'=>$this->money((float)$calc['fixed_markup_base_cost']),
                    'logistics'=>$this->money((float)$calc['logistics_cost']),'total'=>$this->money($totalCost),
                ],
                'pricing'=>[
                    'markup_base'=>$this->money($markupBase),'default_markup_percentage'=>$this->percent($defaultRate*100),'applied_markup_percentage'=>$this->percent($appliedRate*100),
                    'main_markup'=>$this->money($mainMarkup),'standard_blocks_markup'=>$this->money((float)$calc['standard_blocks_markup']),
                    'components_markup'=>$this->money((float)$calc['fixed_components_markup']),'assembly_base'=>$this->money((float)$calc['assembly_base']),
                    'assembly_markup_percentage'=>$this->percent($this->assemblyRate()*100),'assembly_charge'=>$this->money((float)$calc['assembly_charge']),
                    'markup_total'=>$this->money($mainMarkup+$fixedMarkup),'raw_selling_price'=>$this->money($raw),'rounding'=>$this->money($rounding),'selling_price'=>$this->money($selling),
                    'tax_rate_percentage'=>$this->percent($taxRate*100),'tax'=>$this->money($tax),'profit'=>$this->money($profit),
                    'profitability_percentage'=>$this->percent($totalCost>0?$profit/$totalCost*100:0),'margin_percentage'=>$this->percent($selling>0?$profit/$selling*100:0),
                ],
            ];
        }
        return $result;
    }

    /** @return array<string,mixed> */
    private function printedPart(string $name,int $width,int $height,int $quantity,string $paper,string $print,string $lamination,bool $printEnabled,?int $forcedPieces=null,string $layoutNote=''): array
    {
        $layout=$this->customLayout($width,$height); $automatic=max(1,(int)$layout['pieces']); $pieces=$forcedPieces!==null?max(1,$forcedPieces):$automatic;
        $sheets=(int)ceil(max(0,$quantity)/$pieces); $paperCost=$this->paperPrice($paper)*$sheets; $laminationCost=$printEnabled?$this->laminationCost($lamination,$sheets):0.0;
        return [
            'name'=>$name,'width'=>$width,'height'=>$height,'quantity'=>$quantity,'paper'=>$paper,'print_type'=>$printEnabled?$print:'0+0','lamination'=>$printEnabled?$lamination:'',
            'pieces_per_sheet'=>$pieces,'sheets'=>$sheets,'paper_cost'=>$paperCost,'print_cost'=>0.0,'lamination_cost'=>$laminationCost,'total'=>$paperCost+$laminationCost,
            'automatic_pieces_per_sheet'=>$automatic,'forced_pieces_per_sheet'=>$pieces!==$automatic?$pieces:null,'layout_note'=>$layoutNote,
            'print_group_sheets'=>0,'print_price_per_sheet'=>0.0,'print_range_key'=>'',
        ];
    }

    /** @param array<int,array<string,mixed>> $parts */
    private function applyGroupedPrintPricing(array &$parts): void
    {
        $groups=[];
        foreach ($parts as $i=>$part) {
            $type=(string)$part['print_type']; $sheets=(int)$part['sheets'];
            if ($type==='0+0'||$sheets<=0) continue;
            if (!isset($groups[$type])) $groups[$type]=['sheets'=>0,'indexes'=>[]];
            $groups[$type]['sheets']+=$sheets; $groups[$type]['indexes'][]=$i;
        }
        foreach ($groups as $type=>$group) {
            $detail=$this->printDetails((string)$type,(int)$group['sheets']);
            foreach ($group['indexes'] as $i) {
                $parts[$i]['print_group_sheets']=(int)$group['sheets'];
                $parts[$i]['print_price_per_sheet']=(float)$detail['price_per_sheet'];
                $parts[$i]['print_range_key']=(string)$detail['range_key'];
                $parts[$i]['print_cost']=(int)$parts[$i]['sheets']*(float)$detail['price_per_sheet'];
                $parts[$i]['print_billed_cost']=(int)$parts[$i]['sheets']*(float)$detail['billed_price_per_sheet'];
                $parts[$i]['total']=(float)$parts[$i]['paper_cost']+(float)$parts[$i]['print_cost']+(float)$parts[$i]['lamination_cost'];
            }
        }
    }

    /** @param array<int,array<string,mixed>> $parts @return array{0:float,1:float,2:float,3:float} */
    private function printedTotals(array $parts): array
    {
        $paper=0.0;$print=0.0;$lam=0.0;
        foreach ($parts as $p) { $paper+=(float)$p['paper_cost'];$print+=(float)$p['print_cost'];$lam+=(float)$p['lamination_cost']; }
        return [$paper,$print,$lam,$paper+$print+$lam];
    }

    /** @param array<int,array<string,mixed>> $parts @return array<int,array<string,mixed>> */
    private function printedBreakdown(array $parts): array
    {
        $out=[];
        foreach ($parts as $p) {
            $printText=$p['print_type']==='0+0'?'без печати':'печать '.$p['print_type'];
            $groupText=$p['print_type']!=='0+0'&&$p['print_group_sheets']>0 ? '; тариф по суммарным '.$p['print_group_sheets'].' листам: '.$this->money((float)$p['print_price_per_sheet']).' ₽/лист ('.$p['print_range_key'].')' : '';
            $note=$p['layout_note']!==''?'; '.$p['layout_note']:'';
            $lam=$p['lamination']!==''?', '.$p['lamination']:'';
            $desc="{$p['width']}×{$p['height']} мм; {$p['paper']}; {$printText}{$lam}; {$p['quantity']} шт. → {$p['sheets']} SRA3 ({$p['pieces_per_sheet']} шт./лист){$note}{$groupText}";
            $out[]=$this->breakdown('Печатная часть',(string)$p['name'],$desc,(float)$p['total'],'cost');
        }
        return $out;
    }

    /** @return array<string,mixed> */
    private function standardBlocks(int $quantity,int $stock,string $mode,array $cfg): array
    {
        $step=max(1,(int)($cfg['purchaseStep']??50)); $unit=max(0.0,(float)($cfg['cost']??$cfg['price']??0)); $rate=max(0.0,(float)($cfg['markup']??0.5));
        $used=min($stock,$quantity); $short=max(0,$quantity-$stock); $purchase=$short>0?(int)(ceil($short/$step)*$step):0; $remaining=$stock+$purchase-$quantity;
        $charged=$mode==='purchase'?$used+$purchase:$quantity; $base=$charged*$unit; $markup=$base*$rate;
        return ['stock'=>$stock,'used_from_stock'=>$used,'shortage'=>$short,'purchase_quantity'=>$purchase,'remaining_stock'=>$remaining,'charged_quantity'=>$charged,
            'unit_cost'=>$this->money($unit),'markup_rate'=>$rate,'base_cost'=>$base,'markup'=>$markup,'client_price'=>$base+$markup,'used_cost_for_assembly'=>$quantity*$unit,'step'=>$step,'pricing_mode'=>$mode];
    }

    private function standardBlocksDescription(array $b,int $quantity): string
    {
        $mode=$b['pricing_mode']==='purchase'?'А — фактическая закупка':'Б — фактический расход';
        return "Нужно {$quantity} компл.; остаток {$b['stock']}; из остатка {$b['used_from_stock']}; к закупке {$b['purchase_quantity']} (кратно {$b['step']}); остаток после заказа {$b['remaining_stock']}; в себестоимость включено {$b['charged_quantity']} компл. × {$b['unit_cost']} ₽. {$mode}.";
    }

    /** @param array<int,array<string,mixed>> $breakdown @param array<string,mixed> $common @param array<int,array<string,mixed>> $logisticsItems */
    private function appendAssemblyAndLogistics(array &$breakdown,array $common,float $assemblyBase,float $assemblyCharge,array $logisticsItems): void
    {
        if ($common['assembly_enabled']) $breakdown[]=$this->breakdown('Наценка','Сборка','База '.$this->money($assemblyBase).' ₽ × '.$this->percent($this->assemblyRate()*100).'%. В себестоимость не включается.',$assemblyCharge,'markup');
        foreach ($logisticsItems as $x) $breakdown[]=$this->breakdown('Логистика',(string)$x['name'],(string)$x['description'],(float)$x['cost'],'cost');
    }

    /** @return array<string,mixed> */
    private function breakdown(string $category,string $name,string $description,float $amount,string $kind): array
    { return ['category'=>$category,'name'=>$name,'description'=>$description,'amount'=>$amount,'kind'=>$kind]; }

    /** @return array<string,mixed> */
    private function printDetails(string $type,int $sheets): array
    {
        if ($type==='0+0'||$sheets<=0) return ['range_key'=>'0+0','price_per_sheet'=>0.0,'total_cost'=>0.0];
        $range=$this->priceRangeKey($sheets); $direct=(array)($this->config['PRINT_PRICES'][$type]??[]);
        if (!$direct) {
            $coeff=(float)($this->config['PRINT_COEFFICIENTS'][$type]??1); $baseType=str_ends_with($type,'+1')?'4+4':'4+0';
            $base=(array)($this->config['PRINT_PRICES'][$baseType]??$this->config['PRINT_PRICES']['4+0']??[]); $direct=array_map(static fn($v):float=>(float)$v*$coeff,$base);
        }
        $price=(float)($direct[$range]??$direct['0-10']??0); $billed=PrintTiers::effectivePrice($direct,$range,$sheets);
        return ['range_key'=>$range,'price_per_sheet'=>$price,'total_cost'=>$price*$sheets,'billed_price_per_sheet'=>$billed];
    }

    private function priceRangeKey(int $sheets): string
    { if ($sheets<10)return'0-10'; if($sheets<50)return'10-50'; if($sheets<100)return'50-100'; if($sheets<200)return'100-200'; return'>200'; }

    /** @return array{pieces:int,orientation:string} */
    private function customLayout(int $width,int $height): array
    {
        $area=(array)($this->config['PRINTABLE_AREA']??[]); $pw=max(1,(int)($area['width']??312)); $ph=max(1,(int)($area['height']??440)); $bleed=max(0,(int)($area['bleed']??2));
        $w=$width+$bleed*2; $h=$height+$bleed*2; $normal=(int)(floor($pw/$w)*floor($ph/$h)); $rotated=(int)(floor($pw/$h)*floor($ph/$w));
        return ['pieces'=>max($normal,$rotated),'orientation'=>$normal>=$rotated?'horizontal':'rotated'];
    }

    private function laminationCost(string $name,int $sheets): float
    {
        if ($name===''||$sheets<=0) return 0.0; $row=$this->postProcessing()[$name]??null;
        if (!is_array($row)||($row['group']??null)!=='lamination'||!$this->supportsCalendarOrSheet($row)) throw new RuntimeException('Недоступная ламинация: '.$name);
        $price=max(0.0,(float)($row['price']??0)); return (string)($row['type']??'fixed')==='per_sheet'?$price*$sheets:$price;
    }

    /** @param mixed $raw @return array<int,string> */
    private function normalizeLogistics(mixed $raw): array
    {
        if (!is_array($raw)) throw new RuntimeException('Некорректный список логистики.'); $out=[];
        foreach ($raw as $v) { $name=trim((string)$v); if($name===''||in_array($name,$out,true))continue; $row=$this->logistics()[$name]??null; if(!is_array($row)||!$this->supportsCalendarOrSheet($row))throw new RuntimeException('Недоступная логистика: '.$name); $out[]=$name; }
        return $out;
    }

    /** @param array<int,string> $names @return array{0:array<int,array<string,mixed>>,1:float} */
    private function logisticsItems(array $names,int $quantity): array
    {
        $items=[];$total=0.0;
        foreach($names as $name){$row=(array)($this->logistics()[$name]??[]);$price=max(0.0,(float)($row['price']??0));$type=(string)($row['type']??'fixed');$cost=$type==='per_piece'?$price*$quantity:$price;$desc=$type==='per_piece'?"{$quantity} шт. × {$price} ₽":'фиксированная стоимость';$items[]=['name'=>$name,'cost'=>$cost,'description'=>$desc];$total+=$cost;}
        return [$items,$total];
    }

    private function normalizeLamination(mixed $raw): string
    { $name=trim((string)$raw); if($name==='')return''; $row=$this->postProcessing()[$name]??null; if(!is_array($row)||($row['group']??null)!=='lamination'||!$this->supportsCalendarOrSheet($row))throw new RuntimeException('Недоступная ламинация: '.$name); return $name; }

    private function requirePaper(mixed $raw): string
    { $name=trim((string)$raw); if($name===''||!array_key_exists($name,(array)($this->config['PAPER_TYPES']??[])))throw new RuntimeException('Выберите корректный тип бумаги.'); return $name; }

    /** @param array<int,mixed> $allowed */
    private function requireAllowedPaper(mixed $raw,array $allowed): string
    { $name=$this->requirePaper($raw); if($allowed&&!in_array($name,array_map('strval',$allowed),true))throw new RuntimeException('Эта бумага недоступна для календарного блока.'); return $name; }

    private function requirePrintType(mixed $raw,bool $allowNoPrint=true): string
    { $type=trim((string)$raw); if(!$allowNoPrint&&$type==='0+0')throw new RuntimeException('Для этой части требуется печать.'); if(!$this->isPrintTypeKnown($type))throw new RuntimeException('Выберите корректный тип печати.'); return $type; }

    private function normalizePricingMode(mixed $raw): string
    { $mode=(string)$raw; return in_array($mode,['purchase','usage'],true)?$mode:'usage'; }

    private function isPrintTypeKnown(string $type): bool
    { return $type!==''&&(array_key_exists($type,(array)($this->config['PRINT_PRICES']??[]))||array_key_exists($type,(array)($this->config['PRINT_COEFFICIENTS']??[]))); }

    private function paperPrice(string $paper): float
    { return max(0.0,(float)($this->config['PAPER_TYPES'][$paper]??0)); }

    private function markupRate(float $cost): float
    {
        return MarkupPolicy::progressiveRate($cost, (array)($this->config['MARKUP_THRESHOLDS'] ?? []));
    }

    /** @param array<int,array<string,mixed>> $parts @return array<string,mixed> */


    private function assemblyRate(): float
    { return max(0.0,(float)($this->calendarConfig()['assemblyMarkup']??0.15)); }

    /** @return array<string,mixed> */ private function calendarConfig(): array { return (array)($this->config['CALENDAR']??[]); }
    /** @return array<string,array<string,mixed>> */ private function postProcessing(): array { return (array)($this->config['SERVICES']['POST_PROCESSING']??[]); }
    /** @return array<string,array<string,mixed>> */ private function logistics(): array { return (array)($this->config['SERVICES']['LOGISTICS']??[]); }
    /** @param array<string,mixed> $row */ private function supportsCalendarOrSheet(array $row): bool { $mods=array_map('strval',(array)($row['modules']??[])); return !$mods||in_array('calendar',$mods,true)||in_array('sheet',$mods,true); }
    /** @param array<string,mixed> $row @return array{width:int,height:int} */ private function publicDimensions(array $row): array { return ['width'=>(int)($row['width']??0),'height'=>(int)($row['height']??0)]; }
    private function rateDescription(float $rate): string { return 'Фиксированная наценка '.$this->percent($rate*100).'%'; }
    private function roundUp(float $value,float $step): float { return $step>0?ceil(round($value/$step,6))*$step:$value; }
    private function money(float $value): float { return round($value+0.0000001,2); }
    private function percent(float $value): float { return round($value+0.0000001,1); }
}
