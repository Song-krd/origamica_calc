<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use CalcV2\Calculation\Digital\BrochureCalculator;
use CalcV2\Calculation\Digital\CalendarCalculator;
use CalcV2\Calculation\Digital\NotepadCalculator;
use CalcV2\Calculation\Digital\SheetCalculator;
use CalcV2\Calculation\Laser\LaserCalculator;
use CalcV2\Calculation\Wideformat\BannerCalculator;
use CalcV2\Calculation\Wideformat\FilmCalculator;
use CalcV2\Calculation\Wideformat\OtherCalculator;
use CalcV2\Calculation\Wideformat\StickerCalculator;
use CalcV2\Configuration\ConfigRepository;
use RuntimeException;

/**
 * Точка входа расчётов: выбирает калькулятор модуля и даёт ему прайс опубликованной редакции
 * с общим налогом и доп. услугами («Настройки системы»). Документы прайса читаются лениво
 * и один раз за время жизни сервиса, поэтому все расчёты одного запроса идут по одной редакции.
 */
final class CalculationService
{
    /** @var array<string,class-string<ModuleCalculator>> */
    private const CALCULATORS = [
        'sheet' => SheetCalculator::class,
        'notepad' => NotepadCalculator::class,
        'brochure' => BrochureCalculator::class,
        'calendar' => CalendarCalculator::class,
        'film' => FilmCalculator::class,
        'banner' => BannerCalculator::class,
        'other' => OtherCalculator::class,
        'stickers' => StickerCalculator::class,
        'laser' => LaserCalculator::class,
    ];

    private ConfigRepository $repository;
    /** @var array<string,mixed>|null|false false — опубликованная редакция ещё не читалась */
    private array|null|false $active = false;
    /** @var array<string,array<string,mixed>> scope → документ прайса */
    private array $documents = [];
    /** @var array<string,mixed>|null */
    private ?array $system;

    /** @param array<string,mixed>|null $system «Настройки системы»; по умолчанию — из опубликованной редакции */
    public function __construct(?ConfigRepository $repository = null, ?array $system = null)
    {
        $this->repository = $repository ?? new ConfigRepository();
        $this->system = $system !== null ? SystemSettings::normalize($system) : null;
    }

    /** @return array<string,mixed> */
    public function meta(string $module, bool $isAdmin = false): array
    {
        return $this->calculator($module)->meta($isAdmin) + ['config_version' => $this->configVersion($module)];
    }

    /** @param array<string,mixed> $input @return array<string,mixed> */
    public function calculate(string $module, array $input, bool $isAdmin, bool $includeFinancials = false): array
    {
        $result = $this->calculator($module)->calculate($input, $isAdmin, $includeFinancials);
        $result['config_version'] = $this->configVersion($module);
        return $result;
    }

    /** Номер опубликованной редакции прайса, по которой модуль считает сейчас. */
    public function configVersion(string $module): int
    {
        $active = $this->activeVersion();
        if ($active === null && $module !== Modules::LASER) {
            throw new RuntimeException('Нет опубликованной конфигурации.');
        }
        return $active ? (int)$active['version_no'] : 0;
    }

    private function calculator(string $module): ModuleCalculator
    {
        $scope = Modules::scope($module);
        $class = self::CALCULATORS[$module];
        return new $class(SystemSettings::apply($module, $this->document($scope), $this->system()));
    }

    /** @return array<string,mixed>|null */
    private function activeVersion(): ?array
    {
        if ($this->active === false) {
            $this->active = $this->repository->activeVersion();
        }
        return $this->active;
    }

    /**
     * Документ прайса опубликованной редакции. Прайса гравировки может не быть (установки до
     * его появления без повторного засева) — тогда модуль считает по встроенному seed.
     *
     * @return array<string,mixed>
     */
    private function document(string $scope): array
    {
        if (isset($this->documents[$scope])) {
            return $this->documents[$scope];
        }
        $active = $this->activeVersion();
        if ($scope === 'laser') {
            $data = null;
            if ($active) {
                try {
                    $data = $this->repository->document((int)$active['id'], 'laser')['data'] ?? null;
                } catch (\Throwable) {
                    $data = null;
                }
            }
            return $this->documents[$scope] = is_array($data) ? $data : self::laserSeed();
        }
        if (!$active) {
            throw new RuntimeException('Нет опубликованной конфигурации.');
        }
        $data = $this->repository->document((int)$active['id'], $scope)['data'] ?? null;
        if (!is_array($data)) {
            throw new RuntimeException("Конфигурация {$scope} повреждена.");
        }
        return $this->documents[$scope] = $data;
    }

    /**
     * Единый налог и доп. услуги из «Настроек системы» активной редакции. Если в документе
     * их ещё нет, SystemSettings::normalize переносит значения из прайса цифровой печати.
     *
     * @return array<string,mixed>
     */
    private function system(): array
    {
        if ($this->system !== null) {
            return $this->system;
        }
        try {
            $legacyDigital = $this->document('digital');
        } catch (\Throwable) {
            $legacyDigital = null;
        }
        try {
            $active = $this->activeVersion();
            $data = $active ? ($this->repository->document((int)$active['id'], 'system')['data'] ?? null) : null;
        } catch (\Throwable) {
            $data = null;
        }
        return $this->system = SystemSettings::normalize(is_array($data) ? $data : [], $legacyDigital);
    }

    /** @return array<string,mixed> встроенный стартовый прайс гравировки */
    private static function laserSeed(): array
    {
        $path = dirname(__DIR__, 2) . '/database/seeds/laser.json';
        $data = is_file($path) ? json_decode((string)file_get_contents($path), true) : null;
        if (!is_array($data)) {
            throw new RuntimeException('Не найден стартовый прайс лазерной гравировки.');
        }
        return $data;
    }
}
