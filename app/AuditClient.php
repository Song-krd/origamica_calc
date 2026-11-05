<?php
declare(strict_types=1);

namespace CalcV2;

/** Request metadata only: never store cookies, passwords or request bodies. */
final class AuditClient
{
    public static function capture(array $server): array
    {
        // Forwarded headers are user-controlled unless the web server validates them.
        // A trusted reverse proxy must configure the server's real-IP module instead.
        $address = (string)($server['REMOTE_ADDR'] ?? '');
        if (str_starts_with(strtolower($address), '::ffff:') && filter_var(substr($address, 7), FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
            $address = substr($address, 7);
        }
        $ip = filter_var($address, FILTER_VALIDATE_IP) ? $address : null;
        $ua = mb_substr(mb_scrub((string)($server['HTTP_USER_AGENT'] ?? ''), 'UTF-8'), 0, 512);
        $ua = preg_replace('/[\x00-\x1f\x7f]/u', ' ', $ua) ?? '';
        $local = $ip !== null && !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
        return ['ip' => $ip, 'network' => $ip === null ? 'unknown' : ($local ? 'local' : 'public'),
            'user_agent' => $ua, 'device' => self::device($ua), 'os' => self::os($ua),
            'browser' => self::browser($ua)];
    }

    private static function device(string $ua): string
    {
        if ($ua === '') return 'Не определено';
        if (preg_match('/bot|crawler|spider|curl|wget|python-requests/i', $ua)) return 'Бот / клиент API';
        if (preg_match('/iPad|Tablet|Android(?!.*Mobile)/i', $ua)) return 'Планшет';
        if (preg_match('/Mobile|iPhone|iPod/i', $ua)) return 'Телефон';
        return 'Компьютер / другое';
    }

    private static function os(string $ua): string
    {
        foreach (['Android' => '/Android/i', 'iOS / iPadOS' => '/iPhone|iPad|iPod/i',
            'Windows' => '/Windows/i', 'ChromeOS' => '/CrOS/i', 'macOS' => '/Macintosh|Mac OS X/i',
            'Linux' => '/Linux/i'] as $name => $pattern) {
            if (preg_match($pattern, $ua)) return $name;
        }
        return 'ОС не определена';
    }

    private static function browser(string $ua): string
    {
        foreach (['Edge' => '/(?:Edg|EdgA|EdgiOS)\/([\d.]+)/', 'Opera' => '/(?:OPR|OPiOS)\/([\d.]+)/',
            'Яндекс Браузер' => '/YaBrowser\/([\d.]+)/', 'Firefox' => '/(?:Firefox|FxiOS)\/([\d.]+)/',
            'Chrome' => '/(?:Chrome|CriOS)\/([\d.]+)/', 'Safari' => '/Version\/([\d.]+).*Safari/'] as $name => $pattern) {
            if (preg_match($pattern, $ua, $match)) return $name . ' ' . $match[1];
        }
        return 'Браузер не определён';
    }
}
