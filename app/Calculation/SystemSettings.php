<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

require_once __DIR__ . '/ExtraServices.php';

use RuntimeException;

/**
 * «Настройки системы» прайса (документ конфигурации scope «system»): единый налог и
 * общий список дополнительных услуг для всех модулей.
 *
 * Хранение: system.taxes.rate (доля выручки, 0.07 = 7 %) и system.extra_services
 * (услуга → {price, type, unit, modules}). Раньше налог задавался в каждом прайсе
 * отдельно (digital TAX_RATE, wideformat calculation.tax_rate, laser TAX_RATE), а
 * доп. услуги — в digital SERVICES.LOGISTICS. Если в документе «system» новых ключей
 * ещё нет, normalize() переносит значения из прайса цифровой печати той же редакции;
 * старые поля в документах модулей больше не читаются расчётом.
 */
final class SystemSettings
{
    public const DEFAULT_TAX_RATE = 0.07;
    public const MAX_TAX_RATE = 0.5;

    private const DIGITAL = ['sheet', 'notepad', 'brochure', 'calendar'];
    private const WIDEFORMAT = ['film', 'banner', 'other', 'stickers'];

    /**
     * @param array<string,mixed> $system документ «system»
     * @param array<string,mixed>|null $legacyDigital прайс цифровой печати той же редакции (для переноса)
     * @return array<string,mixed>
     */
    public static function normalize(array $system, ?array $legacyDigital = null): array
    {
        if (!is_array($system['taxes'] ?? null) || !array_key_exists('rate', $system['taxes'])) {
            $rate = $legacyDigital['TAX_RATE'] ?? ($system['tax_rate'] ?? self::DEFAULT_TAX_RATE);
            $system['taxes'] = (is_array($system['taxes'] ?? null) ? $system['taxes'] : []) + ['rate' => is_numeric($rate) ? (float)$rate : self::DEFAULT_TAX_RATE];
        }
        unset($system['tax_rate']);

        if (!is_array($system['extra_services'] ?? null)) {
            $system['extra_services'] = self::migrateLegacyServices($legacyDigital['SERVICES']['LOGISTICS'] ?? []);
        }
        return $system;
    }

    /**
     * Перенос digital SERVICES.LOGISTICS с сохранением фактического поведения:
     * календарь принимал услуги листовой продукции, а блокноты доп. услуги не считали.
     *
     * @return array<string,array<string,mixed>>
     */
    private static function migrateLegacyServices(mixed $legacy): array
    {
        $out = [];
        foreach (is_array($legacy) ? $legacy : [] as $name => $row) {
            if (!is_array($row) || trim((string)$name) === '') continue;
            $modules = array_values(array_intersect(array_map('strval', (array)($row['modules'] ?? [])), ['sheet', 'brochure', 'calendar']));
            if (in_array('sheet', $modules, true) && !in_array('calendar', $modules, true)) $modules[] = 'calendar';
            $type = (string)($row['type'] ?? 'fixed') === 'per_piece' ? 'per_piece' : 'fixed';
            $out[(string)$name] = [
                'price' => is_numeric($row['price'] ?? null) ? $row['price'] + 0 : 0,
                'type' => $type,
                'unit' => (string)($row['unit'] ?? ($type === 'fixed' ? 'заказ' : 'шт')),
                'modules' => self::orderModules($modules),
            ];
        }
        return $out;
    }

    /** @param list<string> $modules @return list<string> */
    private static function orderModules(array $modules): array
    {
        return array_values(array_filter(array_keys(ExtraServices::MODULES), static fn(string $id): bool => in_array($id, $modules, true)));
    }

    /** @param array<string,mixed> $system */
    public static function validate(array $system): void
    {
        $rate = $system['taxes']['rate'] ?? null;
        if (!is_numeric($rate) || (float)$rate < 0 || (float)$rate > self::MAX_TAX_RATE) {
            throw new RuntimeException('Ставка налога должна быть от 0 до 50 %.');
        }
        $services = $system['extra_services'] ?? [];
        if (!is_array($services)) throw new RuntimeException('Список дополнительных услуг повреждён.');
        foreach ($services as $name => $row) {
            $label = trim((string)$name);
            if ($label === '' || !is_array($row)) throw new RuntimeException('У дополнительной услуги должно быть название.');
            if (!is_numeric($row['price'] ?? null) || (float)$row['price'] < 0) throw new RuntimeException("Цена услуги «{$label}» должна быть числом не меньше нуля.");
            if (!in_array((string)($row['type'] ?? ''), ExtraServices::TYPES, true)) throw new RuntimeException("Выберите, как считать услугу «{$label}»: за заказ или за изделие.");
            $modules = $row['modules'] ?? [];
            if (!is_array($modules)) throw new RuntimeException("Модули услуги «{$label}» указаны неверно.");
            foreach ($modules as $module) {
                if (!array_key_exists((string)$module, ExtraServices::MODULES)) throw new RuntimeException("Неизвестный модуль «{$module}» у услуги «{$label}».");
            }
        }
    }

    public static function taxRate(array $system): float
    {
        $rate = $system['taxes']['rate'] ?? self::DEFAULT_TAX_RATE;
        return is_numeric($rate) ? max(0.0, min(self::MAX_TAX_RATE, (float)$rate)) : self::DEFAULT_TAX_RATE;
    }

    /**
     * Подставляет общий налог и доп. услуги в прайс модуля, вместо его собственных полей.
     *
     * @param array<string,mixed> $config прайс модуля
     * @param array<string,mixed> $system нормализованные «Настройки системы»
     * @return array<string,mixed>
     */
    public static function apply(string $module, array $config, array $system): array
    {
        $rate = self::taxRate($system);
        if (in_array($module, self::WIDEFORMAT, true)) {
            $config['calculation'] = (is_array($config['calculation'] ?? null) ? $config['calculation'] : []);
            $config['calculation']['tax_rate'] = $rate;
        } elseif (in_array($module, self::DIGITAL, true) || $module === 'laser') {
            $config['TAX_RATE'] = $rate;
        }
        $config[ExtraServices::CONFIG_KEY] = is_array($system['extra_services'] ?? null) ? $system['extra_services'] : [];
        return $config;
    }

    /** Стартовые «Настройки системы» из seed — для новых установок и тестов без БД. */
    public static function seed(): array
    {
        $path = dirname(__DIR__, 2) . '/database/seeds/system.json';
        $data = is_file($path) ? json_decode((string)file_get_contents($path), true) : null;
        return self::normalize(is_array($data) ? $data : []);
    }
}
