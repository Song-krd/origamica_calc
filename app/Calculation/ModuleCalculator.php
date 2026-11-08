<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

/**
 * Калькулятор модуля. Получает в конструкторе прайс модуля с подставленными «Настройками
 * системы» (SystemSettings::apply) и ничего не читает из БД. Себестоимость, закупку и
 * поставщиков отдаёт только при $isAdmin = true (блок `admin` результата и мета-данных).
 */
interface ModuleCalculator
{
    /** @return array<string,mixed> варианты для формы калькулятора */
    public function meta(bool $isAdmin = false): array;

    /**
     * @param array<string,mixed> $input параметры заказа из формы
     * @return array<string,mixed>
     */
    public function calculate(array $input, bool $isAdmin = false): array;
}
