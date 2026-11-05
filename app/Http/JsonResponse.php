<?php
declare(strict_types=1);

namespace CalcV2\Http;

final class JsonResponse
{
    public static function send(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        exit;
    }

    public static function ok(array $data = []): never
    {
        self::send(['ok' => true] + $data);
    }

    public static function error(string $message, int $status = 400, array $extra = []): never
    {
        self::send(['ok' => false, 'error' => $message] + $extra, $status);
    }
}
