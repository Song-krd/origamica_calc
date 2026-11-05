<?php
declare(strict_types=1);

namespace CalcV2\Security;

final class Csrf
{
    public static function token(): string
    {
        if (!isset($_SESSION['calc_v2_csrf']) || !is_string($_SESSION['calc_v2_csrf'])) {
            $_SESSION['calc_v2_csrf'] = bin2hex(random_bytes(24));
        }
        return $_SESSION['calc_v2_csrf'];
    }

    public static function validate(?string $token): bool
    {
        $expected = self::token();
        return is_string($token) && $token !== '' && hash_equals($expected, $token);
    }

    public static function fromRequest(array $input = []): ?string
    {
        $header = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
        if (is_string($header) && $header !== '') {
            return $header;
        }
        $body = $input['_csrf'] ?? null;
        return is_string($body) ? $body : null;
    }
}
