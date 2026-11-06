<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use RuntimeException;
use Throwable;

/**
 * Compares several quantities of the same product.
 *
 * It does not contain any pricing: every quantity is calculated by the same server engine
 * as a separate calculation, with identical parameters except the quantity. All variants
 * of one request use one loaded price edition. The variants are alternatives, not a sum.
 */
final class ComparisonService
{
    public const MODULES = ['sheet', 'notepad', 'brochure', 'calendar'];
    public const MIN_QUANTITIES = 2;
    public const MAX_QUANTITIES = 5;
    public const MAX_QUANTITY = 1000000;

    /** @var callable(string,array,bool):array */
    private $calculator;

    /** @param null|callable(string,array,bool):array $calculator replaces the engine in tests */
    public function __construct(?CalculationService $calculations = null, ?callable $calculator = null)
    {
        if ($calculator === null) {
            $calculations ??= new CalculationService();
            $calculator = static fn(string $module, array $params, bool $isAdmin): array => $calculations->calculate($module, $params, $isAdmin);
        }
        $this->calculator = $calculator;
    }

    /**
     * Strict list of 2–5 distinct positive integers; duplicates are removed, order is kept.
     *
     * @return array{0:list<int>,1:int} quantities and number of removed duplicates
     */
    public static function normalizeQuantities(mixed $raw): array
    {
        if (!is_array($raw) || !array_is_list($raw)) {
            throw new RuntimeException('Укажите тиражи списком чисел.');
        }
        if (count($raw) > 20) {
            throw new RuntimeException('Слишком много значений тиража.');
        }
        $seen = [];
        $removed = 0;
        foreach ($raw as $value) {
            if (is_int($value)) $number = $value;
            elseif (is_string($value) && preg_match('/^\s*\d{1,9}\s*$/', $value)) $number = (int)trim($value);
            elseif (is_float($value) && floor($value) === $value) $number = (int)$value;
            else throw new RuntimeException('Тираж должен быть целым положительным числом.');
            if ($number < 1 || $number > self::MAX_QUANTITY) {
                throw new RuntimeException('Тираж должен быть от 1 до ' . number_format(self::MAX_QUANTITY, 0, '', ' ') . ' шт.');
            }
            if (isset($seen[$number])) { $removed++; continue; }
            $seen[$number] = true;
        }
        $list = array_map('intval', array_keys($seen));
        if (count($list) < self::MIN_QUANTITIES) {
            throw new RuntimeException('Для сравнения нужно минимум ' . self::MIN_QUANTITIES . ' разных тиража.');
        }
        if (count($list) > self::MAX_QUANTITIES) {
            throw new RuntimeException('Для сравнения можно указать не больше ' . self::MAX_QUANTITIES . ' тиражей.');
        }
        return [$list, $removed];
    }

    /**
     * @param array<string,mixed> $params parameters of the product; "quantity" is replaced per variant
     * @return array<string,mixed>
     */
    public function compare(string $module, array $params, mixed $quantities, bool $isAdmin): array
    {
        if (!in_array($module, self::MODULES, true)) {
            throw new RuntimeException('Сравнение тиражей доступно для цифровой печати: листовая продукция, блокноты, брошюры, календари.');
        }
        [$list, $removed] = self::normalizeQuantities($quantities);
        $variants = [];
        $versions = [];
        foreach ($list as $quantity) {
            $variantParams = $params;
            $variantParams['quantity'] = $quantity;
            try {
                $result = ($this->calculator)($module, $variantParams, $isAdmin);
                $variant = self::variant($quantity, $result);
                $versions[(int)($result['config_version'] ?? 0)] = true;
            } catch (RuntimeException $e) {
                $variant = ['requested_quantity' => $quantity, 'ok' => false, 'error' => $e->getMessage()];
            } catch (Throwable $e) {
                // Details stay in the server log without the parameters; the user sees a neutral text.
                error_log('[Calculator V2] compare ' . $module . ': ' . get_class($e));
                $variant = ['requested_quantity' => $quantity, 'ok' => false, 'error' => 'Не удалось рассчитать этот тираж.'];
            }
            $variants[] = $variant;
        }
        return [
            'module' => $module,
            'variants' => $variants,
            'removed_duplicates' => $removed,
            'config_version' => $versions ? array_key_first($versions) : null,
            'alternatives' => true,
        ];
    }

    /** @param array<string,mixed> $result @return array<string,mixed> */
    public static function variant(int $requested, array $result): array
    {
        $time = (array)($result['production_time'] ?? []);
        $calculation = (int)($result['calculation_quantity'] ?? $result['quantity'] ?? $requested);
        return [
            'requested_quantity' => $requested,
            'calculation_quantity' => $calculation,
            'quantity_adjusted' => $calculation !== $requested,
            'ok' => true,
            'selling_price' => round((float)($result['selling_price'] ?? 0), 2),
            'price_per_piece' => round((float)($result['price_per_piece'] ?? 0), 2),
            'production_time' => $time ? [
                'label' => (string)($time['label'] ?? ''),
                'min_days' => isset($time['min_days']) ? (int)$time['min_days'] : null,
                'max_days' => isset($time['max_days']) ? (int)$time['max_days'] : null,
            ] : null,
            'delivery_included' => ProposalService::hasDelivery($result),
            'config_version' => (int)($result['config_version'] ?? 0),
        ];
    }
}
