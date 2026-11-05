<?php
declare(strict_types=1);

namespace CalcV2;

/** Country lookup is restricted to the admin audit view, never the login path. */
final class AuditGeoIp
{
    public static function country(string $ip, float $deadline): ?string
    {
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return null;
        $path = Bootstrap::root() . '/storage/tmp/geoip-' . hash('sha256', $ip) . '.json';
        $cached = is_file($path) ? json_decode((string)@file_get_contents($path), true) : null;
        if (is_array($cached) && ($cached['expires'] ?? 0) > time()) {
            return self::validCode($cached['country_code'] ?? null);
        }
        $timeout = min(0.8, $deadline - microtime(true));
        if ($timeout < 0.1) return null;
        $url = 'https://ipwho.is/' . rawurlencode($ip) . '?fields=success,country_code';
        $context = stream_context_create(['http' => ['timeout' => $timeout, 'follow_location' => 0,
            'header' => "Accept: application/json\r\nUser-Agent: Origamica-Calculator\r\n"],
            'ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]);
        if (function_exists('curl_init')) {
            $curl = curl_init($url);
            curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_TIMEOUT_MS => (int)($timeout * 1000), CURLOPT_CONNECTTIMEOUT_MS => (int)($timeout * 1000),
                CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2]);
            $raw = curl_exec($curl);
            if (curl_getinfo($curl, CURLINFO_HTTP_CODE) !== 200) $raw = false;
            curl_close($curl);
        } else {
            $raw = @file_get_contents($url, false, $context, 0, 8192);
        }
        $data = $raw === false ? null : json_decode($raw, true);
        $code = ($data['success'] ?? false) === true ? self::validCode($data['country_code'] ?? null) : null;
        // Negative caching also bounds repeated failures; inability to cache is harmless.
        @file_put_contents($path, json_encode(['country_code' => $code,
            'expires' => time() + ($code ? 30 * 86400 : 3600)]), LOCK_EX);
        return $code;
    }

    private static function validCode(mixed $value): ?string
    {
        return is_string($value) && preg_match('/^[A-Z]{2}$/D', $value) && $value !== 'XX' ? $value : null;
    }
}
