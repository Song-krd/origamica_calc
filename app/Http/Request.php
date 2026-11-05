<?php
declare(strict_types=1);

namespace CalcV2\Http;

final class Request
{
    public static function input(): array
    {
        $type = $_SERVER['CONTENT_TYPE'] ?? '';
        if (str_contains($type, 'application/json')) {
            $raw = file_get_contents('php://input');
            if ($raw === false || trim($raw) === '') {
                return [];
            }
            $data = json_decode($raw, true);
            return is_array($data) ? $data : [];
        }
        return $_POST;
    }

    public static function action(): string
    {
        return (string)($_GET['action'] ?? $_POST['action'] ?? 'status');
    }
}
