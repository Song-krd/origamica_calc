<?php
declare(strict_types=1);

namespace CalcV2\Security;

use RuntimeException;

final class LoginLockedException extends RuntimeException
{
    public function __construct(public readonly int $secondsLeft)
    {
        $minutes = max(1, (int)ceil($secondsLeft / 60));
        parent::__construct("Слишком много неверных паролей. Вход с этого устройства временно закрыт — попробуйте через {$minutes} мин.");
    }
}
