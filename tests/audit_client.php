<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::autoload();

use CalcV2\AuditClient;

function auditCheck(bool $ok, string $message): void
{
    if (!$ok) throw new RuntimeException($message);
}

$client = AuditClient::capture(['REMOTE_ADDR' => '192.168.1.15',
    'HTTP_X_FORWARDED_FOR' => '8.8.8.8', 'HTTP_CF_IPCOUNTRY' => 'US',
    'HTTP_USER_AGENT' => 'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36']);
auditCheck($client['ip'] === '192.168.1.15' && $client['network'] === 'local', 'Do not trust spoofed forwarded headers');
auditCheck($client['device'] === 'Телефон' && $client['os'] === 'Android' && $client['browser'] === 'Chrome 130.0.0.0', 'Android phone');
auditCheck(!isset($client['country_code']), 'Do not trust a client country header');
$client = AuditClient::capture(['REMOTE_ADDR' => '::ffff:192.168.1.15']);
auditCheck($client['ip'] === '192.168.1.15' && $client['network'] === 'local', 'IPv4-mapped IPv6');
$client = AuditClient::capture(['REMOTE_ADDR' => '2606:4700:4700::1111',
    'HTTP_USER_AGENT' => 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0']);
auditCheck($client['network'] === 'public' && $client['browser'] === 'Edge 130.0.0.0', 'IPv6 and browser precedence');
$client = AuditClient::capture(['REMOTE_ADDR' => 'invalid', 'HTTP_USER_AGENT' => str_repeat('x', 600) . "\xff\r\n"]);
auditCheck($client['ip'] === null && mb_strlen($client['user_agent']) === 512 && mb_check_encoding($client['user_agent']), 'Bound untrusted metadata');
auditCheck(AuditClient::capture([])['ip'] === null, 'CLI and old records have no invented address');
echo "Audit client OK\n";
