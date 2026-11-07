<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false);
use CalcV2\Backup\OffsiteBackup;

$dir = sys_get_temp_dir() . '/offsite-test-' . bin2hex(random_bytes(4));
mkdir($dir);
file_put_contents($dir . '/r.php', '<?php if ($_SERVER["REQUEST_METHOD"]==="PUT" && ($_SERVER["PHP_AUTH_USER"]??"")==="u" && ($_SERVER["PHP_AUTH_PW"]??"")==="p") { file_put_contents(__DIR__."/".basename(parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH)), file_get_contents("php://input")); http_response_code(201); } else { http_response_code(401); }');
$proc = proc_open([PHP_BINARY, '-S', '127.0.0.1:8097', '-t', $dir, $dir . '/r.php'], [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
usleep(700000);
$src = $dir . '/backup-test.zip';
file_put_contents($src, 'zipdata');
try {
    assert(OffsiteBackup::upload($src, ['url' => 'http://127.0.0.1:8097/b'])['ok'] === false, 'http без allow_insecure запрещён');
    $cfg = ['url' => 'http://127.0.0.1:8097/b', 'user' => 'u', 'password' => 'p', 'allow_insecure' => true];
    $r = OffsiteBackup::upload($src, $cfg);
    assert($r['ok'] === true, $r['message']);
    assert(file_get_contents($dir . '/backup-test.zip') === 'zipdata');
    assert(OffsiteBackup::upload($src, ['password' => 'x'] + $cfg)['ok'] === false, 'неверный пароль');
} finally {
    proc_terminate($proc);
    array_map('unlink', glob($dir . '/*'));
    rmdir($dir);
}
echo "Offsite OK\n";
