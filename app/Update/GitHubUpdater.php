<?php
declare(strict_types=1);
namespace CalcV2\Update;

use CalcV2\Bootstrap;
use CalcV2\Config\AppConfig;
use RuntimeException;
use ZipArchive;

final class GitHubUpdater
{
    private const API = 'https://api.github.com/repos/Song-krd/origamica_calc';
    private const MAX_PACKAGE = 67108864;
    private string $root;
    private array $current;
    private \Closure $request;
    private \Closure $apply;

    public function __construct(?string $root = null, ?array $current = null, ?\Closure $request = null, ?\Closure $apply = null)
    {
        $this->root = $root ?? Bootstrap::root();
        $this->current = $current ?? AppConfig::version();
        $this->request = $request ?? (new GitHubHttpClient())->request(...);
        $this->apply = $apply ?? (new UpdateService())->applyPackage(...);
    }

    public function check(bool $force = false): array
    {
        $token = $this->token();
        $base = ['configured' => $token !== '', 'current_version' => (string)$this->current['version'], 'available' => false];
        if ($token === '') return $base;
        $releases = $this->catalog($token, $force);
        if (!$releases) return $base + ['message' => 'В репозитории пока нет стабильных релизов.'];
        $latest = $releases[count($releases)-1];
        $next = null;
        foreach ($releases as $release) {
            if (version_compare($release['version'], $base['current_version'], '>')) { $next = $release; break; }
        }
        return array_replace($base, ['available' => $next !== null,'latest_version' => $latest['version'],
            'latest_notes' => $latest['notes'],'release' => $next,'intermediate' => $next !== null && $next['version'] !== $latest['version']]);
    }

    public function saveToken(string $token): void
    {
        $token = trim($token);
        if (!preg_match('/^[A-Za-z0-9_]{20,255}$/D', $token)) throw new RuntimeException('Укажите действительный GitHub-токен.');
        // Verify repository access before replacing a working token. No secrets enter API responses.
        $this->catalog($token, true, false);
        $this->directory($this->root.'/storage/updates');
        $path = $this->root.'/storage/updates/github-access.json';
        $tmp = $path.'.'.bin2hex(random_bytes(6)).'.tmp';
        $file = @fopen($tmp, 'x');
        if ($file === false) throw new RuntimeException('Не удалось сохранить подключение GitHub.');
        try {
            $json = json_encode(['token' => $token], JSON_THROW_ON_ERROR);
            if (!chmod($tmp, 0600) || fwrite($file, $json) !== strlen($json)) throw new RuntimeException('Не удалось сохранить подключение GitHub. Проверьте права storage/updates.');
            fclose($file); $file = null;
            if (!rename($tmp, $path)) throw new RuntimeException('Не удалось сохранить подключение GitHub. Проверьте права storage/updates.');
        } finally { if (is_resource($file)) fclose($file); if (is_file($tmp)) @unlink($tmp); }
        @unlink($this->root.'/storage/tmp/github-releases.json');
    }

    public function disconnect(): void
    {
        $path = $this->root.'/storage/updates/github-access.json';
        if (is_file($path) && !unlink($path)) throw new RuntimeException('Не удалось удалить подключение GitHub.');
        @unlink($this->root.'/storage/tmp/github-releases.json');
    }

    public function install(string $version): array
    {
        $status = $this->check(true);
        $release = $status['release'] ?? null;
        if (!$release || $release['version'] !== $version) throw new RuntimeException('Список обновлений изменился. Проверьте обновления ещё раз.');
        $asset = $release['asset'] ?? null;
        if (!$asset) throw new RuntimeException('В релизе нет проверенного ZIP-пакета обновления. Установите пакет вручную.');
        $this->directory($this->root.'/storage/tmp');
        $path = $this->root.'/storage/tmp/github-update-'.bin2hex(random_bytes(8)).'.zip';
        try {
            ($this->request)(self::API.'/releases/assets/'.$asset['id'], $this->token(), 'application/octet-stream', self::MAX_PACKAGE, $path);
            if (!is_file($path) || filesize($path) !== $asset['size'] || !hash_equals($asset['sha256'], hash_file('sha256', $path))) {
                throw new RuntimeException('Пакет загружен не полностью или его контрольная сумма не совпадает. Обновление отменено.');
            }
            $zip = new ZipArchive();
            if ($zip->open($path) !== true) throw new RuntimeException('GitHub вернул некорректный ZIP-пакет.');
            try {
                $manifest = json_decode((string)$zip->getFromName('manifest.json'), true);
                $fileVersion = json_decode((string)$zip->getFromName('files/version.json'), true);
                if (($manifest['version'] ?? null) !== $version || ($fileVersion['version'] ?? null) !== $version) {
                    throw new RuntimeException('Версия внутри пакета не соответствует выбранному релизу.');
                }
            } finally { $zip->close(); }
            // Existing updater validates compatibility, creates a backup, applies files and rolls back on failure.
            return ($this->apply)($path);
        } finally { if (is_file($path)) @unlink($path); }
    }

    private function token(): string
    {
        $path = $this->root.'/storage/updates/github-access.json';
        if (!is_file($path)) return '';
        $data = json_decode((string)file_get_contents($path), true);
        $token = $data['token'] ?? '';
        return is_string($token) && preg_match('/^[A-Za-z0-9_]{20,255}$/D', $token) ? $token : '';
    }

    private function catalog(string $token, bool $force, bool $cache = true): array
    {
        $path = $this->root.'/storage/tmp/github-releases.json';
        $key = hash('sha256', $token);
        if (!$force && is_file($path)) {
            $saved = json_decode((string)file_get_contents($path), true);
            if (($saved['key'] ?? '') === $key && ($saved['expires'] ?? 0) > time() && is_array($saved['releases'] ?? null)) return $saved['releases'];
        }
        $raw = ($this->request)(self::API.'/releases?per_page=100', $token, 'application/vnd.github+json', 8388608, null);
        $data = json_decode($raw, true);
        if (!is_array($data) || !array_is_list($data)) throw new RuntimeException('GitHub вернул некорректный список релизов.');
        $releases = [];
        foreach ($data as $row) {
            if (!is_array($row) || ($row['draft'] ?? true) || ($row['prerelease'] ?? true)
                || !preg_match('/^v?(\d+\.\d+\.\d+)$/D', (string)($row['tag_name'] ?? ''), $m)) continue;
            $version = $m[1]; $asset = null;
            foreach ((array)($row['assets'] ?? []) as $a) {
                if (!is_array($a) || ($a['name'] ?? '') !== 'calculator-v2-update-'.$version.'.zip'
                    || ($a['state'] ?? '') !== 'uploaded' || !is_int($a['id'] ?? null) || $a['id'] < 1
                    || !is_int($a['size'] ?? null) || $a['size'] < 1 || $a['size'] > self::MAX_PACKAGE
                    || !preg_match('/^sha256:([a-f0-9]{64})$/D', (string)($a['digest'] ?? ''), $hash)) continue;
                $asset = ['id' => $a['id'], 'size' => $a['size'], 'sha256' => $hash[1]];
                break;
            }
            $releases[] = ['version' => $version,'notes' => mb_strcut((string)($row['body'] ?? ''),0,100000,'UTF-8'),
                'url' => 'https://github.com/Song-krd/origamica_calc/releases/tag/'.rawurlencode((string)$row['tag_name']), 'asset' => $asset];
        }
        usort($releases, static fn($a,$b)=>version_compare($a['version'],$b['version']));
        if ($cache) {
            $this->directory($this->root.'/storage/tmp');
            @file_put_contents($path, json_encode(['key' => $key,'expires' => time()+600,'releases' => $releases], JSON_INVALID_UTF8_SUBSTITUTE), LOCK_EX);
        }
        return $releases;
    }

    private function directory(string $path): void
    {
        if ((!is_dir($path) && !mkdir($path,0775,true)) || !is_writable($path)) throw new RuntimeException('Каталог обновлений недоступен для записи.');
    }
}
