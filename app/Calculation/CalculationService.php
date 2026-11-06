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
use CalcV2\Configuration\ConfigRepository;
use RuntimeException;

final class CalculationService
{
    private DigitalConfig $digital;
    private WideformatConfig $wideformat;
    private ?LaserConfig $laserConfig = null;
    /** @var array<string,mixed>|null */
    private ?array $system;

    /** @param array<string,mixed>|null $system «Настройки системы»; по умолчанию — из опубликованной редакции */
    public function __construct(?DigitalConfig $digital = null, ?WideformatConfig $wideformat = null, ?array $system = null)
    {
        $this->digital = $digital ?? new DigitalConfig();
        $this->wideformat = $wideformat ?? new WideformatConfig();
        $this->system = $system !== null ? SystemSettings::normalize($system) : null;
    }

    /** Единый налог и доп. услуги из «Настроек системы» активной редакции. */
    private function system(): array
    {
        if ($this->system !== null) return $this->system;
        try {
            $repository = new ConfigRepository();
            $active = $repository->activeVersion();
            $data = $active ? ($repository->document((int)$active['id'], 'system')['data'] ?? null) : null;
            $this->system = SystemSettings::normalize(is_array($data) ? $data : [], $this->digital->all());
        } catch (\Throwable) {
            $this->system = SystemSettings::normalize([], $this->digital->all());
        }
        return $this->system;
    }

    /** Прайс модуля с подставленными общим налогом и доп. услугами. */
    private function config(string $module): array
    {
        $raw = match ($module) {
            'sheet', 'notepad', 'brochure', 'calendar' => $this->digital->all(),
            'film', 'banner', 'other', 'stickers' => $this->wideformat->all(),
            'laser' => $this->laser()->all(),
            default => throw new RuntimeException('Модуль ещё не перенесён в V2.'),
        };
        return SystemSettings::apply($module, $raw, $this->system());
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
            'sheet' => (new SheetCalculator($this->config('sheet')))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'notepad' => (new NotepadCalculator($this->config('notepad')))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'calendar' => (new CalendarCalculator($this->config('calendar')))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'brochure' => (new BrochureCalculator($this->config('brochure')))->meta() + [
                'config_version' => $this->digital->versionNo(),
            ],
            'film' => (new FilmCalculator($this->config('film')))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'banner' => (new BannerCalculator($this->config('banner')))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'other' => (new OtherCalculator($this->config('other')))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'stickers' => (new StickerCalculator($this->config('stickers')))->meta($isAdmin) + [
                'config_version' => $this->wideformat->versionNo(),
            ],
            'laser' => (new LaserCalculator($this->config('laser')))->meta($isAdmin) + [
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
            'sheet' => (new SheetCalculator($this->config('sheet')))->calculate($input, $isAdmin),
            'notepad' => (new NotepadCalculator($this->config('notepad')))->calculate($input, $isAdmin),
            'calendar' => (new CalendarCalculator($this->config('calendar')))->calculate($input, $isAdmin),
            'brochure' => (new BrochureCalculator($this->config('brochure')))->calculate($input, $isAdmin),
            'film' => (new FilmCalculator($this->config('film')))->calculate($input, $isAdmin),
            'banner' => (new BannerCalculator($this->config('banner')))->calculate($input, $isAdmin),
            'other' => (new OtherCalculator($this->config('other')))->calculate($input, $isAdmin),
            'stickers' => (new StickerCalculator($this->config('stickers')))->calculate($input, $isAdmin),
            'laser' => (new LaserCalculator($this->config('laser')))->calculate($input, $isAdmin),
            default => throw new RuntimeException('Модуль ещё не перенесён в V2.'),
        };
        $result['config_version'] = $this->configVersion($module);
        return $result;
    }
}
