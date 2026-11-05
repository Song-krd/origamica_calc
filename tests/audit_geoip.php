<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false);

// Fake HTTPS transport: validates country parsing/caching without disclosing an IP.
final class AuditGeoTransport
{
    public $context;
    public static string $body = '{"success":true,"country_code":"US"}';
    public static int $calls = 0;
    private int $position = 0;
    public function stream_open($path, $mode, $options, &$opened): bool
    {
        if ($path !== 'https://ipwho.is/8.8.4.4?fields=success,country_code') throw new RuntimeException('Unexpected destination');
        $opts = stream_context_get_options($this->context);
        if (($opts['ssl']['verify_peer'] ?? false) !== true) throw new RuntimeException('TLS verification disabled');
        self::$calls++;
        return true;
    }
    public function stream_read($count): string { $s = substr(self::$body, $this->position, $count); $this->position += strlen($s); return $s; }
    public function stream_eof(): bool { return $this->position >= strlen(self::$body); }
    public function stream_stat(): array { return []; }
}

// cURL has its own native transport; this isolated fixture exercises stream fallback.
if (extension_loaded('curl')) { echo "Audit GeoIP transport fixture skipped (requires stream fallback)\n"; exit(0); }
$cache = dirname(__DIR__) . '/storage/tmp/geoip-' . hash('sha256', '8.8.4.4') . '.json';
if (file_exists($cache)) throw new RuntimeException('Fixture would overwrite an existing cache');
stream_wrapper_unregister('https');
stream_wrapper_register('https', AuditGeoTransport::class);
try {
    $lookup = static fn($ip) => \CalcV2\AuditGeoIp::country($ip, microtime(true) + 2);
    if ($lookup('127.0.0.1') !== null || $lookup('::1') !== null || AuditGeoTransport::$calls !== 0) throw new RuntimeException('Local IP disclosed');
    if ($lookup('8.8.4.4') !== 'US' || $lookup('8.8.4.4') !== 'US' || AuditGeoTransport::$calls !== 1) throw new RuntimeException('Country cache failed');
    unlink($cache);
    AuditGeoTransport::$body = '{"success":true,"country_code":"<script>"}';
    if ($lookup('8.8.4.4') !== null) throw new RuntimeException('Invalid country accepted');
    $calls = AuditGeoTransport::$calls;
    if ($lookup('8.8.4.4') !== null || AuditGeoTransport::$calls !== $calls) throw new RuntimeException('Negative cache failed');
    echo "Audit GeoIP parsing / TLS / cache / private-IP exclusion OK\n";
} finally {
    if (file_exists($cache)) unlink($cache);
    stream_wrapper_restore('https');
}
