<?php
declare(strict_types=1);

namespace CalcV2\Backup;

use CalcV2\Config\AppConfig;

/**
 * Выгрузка готовой резервной копии на WebDAV (например, Synology NAS).
 * Настройки лежат только в app/config/local.php (в backup и в Git не попадают):
 *   'offsite' => ['url' => 'https://nas.example.com:5006/backups/', 'user' => '...', 'password' => '...']
 * Пароль уходит в запросе, поэтому по умолчанию разрешён только https://.
 * Для проверки в локальной сети можно явно указать 'allow_insecure' => true.
 */
final class OffsiteBackup
{
    /** @return array<string,mixed>|null */
    public static function config(): ?array
    {
        try {
            $cfg = AppConfig::local()['offsite'] ?? null;
        } catch (\Throwable) {
            return null;
        }
        return is_array($cfg) && !empty($cfg['url']) ? $cfg : null;
    }

    public static function isConfigured(): bool
    {
        return self::config() !== null;
    }

    /**
     * @param array<string,mixed>|null $config
     * @return array{ok:bool,message:string}
     */
    public static function upload(string $path, ?array $config = null): array
    {
        $config ??= self::config();
        if ($config === null) {
            return ['ok' => false, 'message' => 'Выгрузка вне сервера не настроена.'];
        }
        $url = rtrim((string)$config['url'], '/');
        if (!str_starts_with($url, 'https://') && !(($config['allow_insecure'] ?? false) === true && str_starts_with($url, 'http://'))) {
            return ['ok' => false, 'message' => 'Адрес WebDAV должен начинаться с https://.'];
        }
        if (!function_exists('curl_init')) {
            return ['ok' => false, 'message' => 'Расширение curl недоступно.'];
        }
        $size = @filesize($path);
        $file = @fopen($path, 'rb');
        if ($file === false || $size === false) {
            return ['ok' => false, 'message' => 'Не удалось открыть файл копии.'];
        }
        $curl = curl_init($url . '/' . rawurlencode(basename($path)));
        curl_setopt_array($curl, [
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $file,
            CURLOPT_INFILESIZE => $size,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_TIMEOUT => 900,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
            CURLOPT_USERPWD => (string)($config['user'] ?? '') . ':' . (string)($config['password'] ?? ''),
        ]);
        curl_exec($curl);
        $code = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $error = curl_error($curl);
        curl_close($curl);
        fclose($file);
        if ($code >= 200 && $code < 300) {
            return ['ok' => true, 'message' => 'Копия выгружена на WebDAV.'];
        }
        return ['ok' => false, 'message' => $error !== '' ? 'Ошибка выгрузки: ' . $error : 'WebDAV ответил кодом ' . $code . '.'];
    }
}
