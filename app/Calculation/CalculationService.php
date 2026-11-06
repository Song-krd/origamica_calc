<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use CalcV2\Calculation\Digital\DigitalConfig;
use CalcV2\Calculation\Digital\SheetCalculator;
use CalcV2\Calculation\Digital\NotepadCalculator;
use CalcV2\Calculation\Digital\CalendarCalculator;
use CalcV2\Calculation\Digital\BrochureCalculator;
use CalcV2\Calculation\Wideformat\WideformatConfig;
use CalcV2\Calculation\Wideformat\FilmCalculator;
use CalcV2\Calculation\Wideformat\BannerCalculator;
use CalcV2\Calculation\Wideformat\OtherCalculator;
use CalcV2\Calculation\Wideformat\StickerCalculator;
use CalcV2\Calculation\Laser\LaserConfig;
use CalcV2\Calculation\Laser\LaserCalculator;
use RuntimeException;

final class CalculationService
{
    private DigitalConfig $digital;
    private WideformatConfig $wideformat;
    private ?LaserConfig $laserConfig = null;

    public function __construct(?DigitalConfig $digital = null, ?WideformatConfig $wideformat = null)
    {
        $this->digital = $digital ?? new DigitalConfig();
        $this->wideformat = $wideformat ?? new WideformatConfig();
    }

    /** Прайс гравировки читается лениво: отдельный документ со встроенным резервом. */
    private function laser(): LaserConfig
    {
        return $this->laserConfig ??= new LaserConfig();
    }

    /** @return array<string,mixed> */
    public function meta(string $module, bool $isAdmin = false): array
    {
        return match ($module) {
            'sheet' => (new SheetCalculator($this->digital->all()))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'notepad' => (new NotepadCalculator($this->digital->all()))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'calendar' => (new CalendarCalculator($this->digital->all()))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'brochure' => (new BrochureCalculator($this->digital->all()))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'film' => (new FilmCalculator($this->wideformat->all()))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'banner' => (new BannerCalculator($this->wideformat->all()))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'other' => (new OtherCalculator($this->wideformat->all()))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'stickers' => (new StickerCalculator($this->wideformat->all()))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'laser' => (new LaserCalculator($this->laser()->all()))->meta($isAdmin) + [
                'config_version' => $this->laser()->versionNo(),
            ],
            default => throw new RuntimeException('Модуль ещё не перенесён в V2.'),
        };
    }

    /** Number of the published price edition a module calculates with right now. */
    public function configVersion(string $module): int
    {
        if ($module === 'laser') return $this->laser()->versionNo();
        return in_array($module, ['film','banner','other','stickers'], true) ? $this->wideformat->versionNo() : $this->digital->versionNo();
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(string $module, array $input, bool $isAdmin): array
    {
        $result = match ($module) {
            'sheet' => (new SheetCalculator($this->digital->all()))->calculate($input, $isAdmin),
            'notepad' => (new NotepadCalculator($this->digital->all()))->calculate($input, $isAdmin),
            'calendar' => (new CalendarCalculator($this->digital->all()))->calculate($input, $isAdmin),
            'brochure' => (new BrochureCalculator($this->digital->all()))->calculate($input, $isAdmin),
            'film' => (new FilmCalculator($this->wideformat->all()))->calculate($input, $isAdmin),
            'banner' => (new BannerCalculator($this->wideformat->all()))->calculate($input, $isAdmin),
            'other' => (new OtherCalculator($this->wideformat->all()))->calculate($input, $isAdmin),
            'stickers' => (new StickerCalculator($this->wideformat->all()))->calculate($input, $isAdmin),
            'laser' => (new LaserCalculator($this->laser()->all()))->calculate($input, $isAdmin),
            default => throw new RuntimeException('Модуль ещё не перенесён в V2.'),
        };
        $result['config_version'] = $this->configVersion($module);
        return $result;
    }
}
