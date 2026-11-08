<?php
declare(strict_types=1);
namespace CalcV2\Update;

use RuntimeException;

/** Bounded HTTPS downloads. GitHub credentials are never forwarded to asset hosts. */
final class GitHubHttpClient
{
    public function request(string $url, string $token, string $accept, int $limit, ?string $destination = null): string
    {
        $deadline = microtime(true) + ($destination === null ? 20 : 90);
        for ($redirects = 0; $redirects <= 5; $redirects++) {
            $remaining = $deadline - microtime(true);
            if ($remaining <= 0) throw new RuntimeException('Истекло время загрузки из GitHub.');
            $host = $this->allowedHost($url);
            $headers = "Accept: {$accept}\r\nUser-Agent: Origamica-Calculator-Updater\r\nX-GitHub-Api-Version: 2022-11-28\r\n";
            if ($host === 'api.github.com' && $token !== '') $headers .= "Authorization: Bearer {$token}\r\n";
            $context = stream_context_create([
                'http' => ['method' => 'GET','timeout' => $remaining,
                    'follow_location' => 0,'ignore_errors' => true,'header' => $headers],
                'ssl' => ['verify_peer' => true,'verify_peer_name' => true],
            ]);
            $source = @fopen($url, 'rb', false, $context);
            if ($source === false) throw new RuntimeException('Не удалось подключиться к GitHub. Проверьте доступ сервера к интернету и поддержку HTTPS в PHP.');
            $response = stream_get_meta_data($source)['wrapper_data'] ?? [];
            $status = 0; $location = '';
            foreach ($response as $line) {
                if (preg_match('#^HTTP/\S+\s+(\d+)#', $line, $m)) $status = (int)$m[1];
                if (stripos($line, 'Location:') === 0) $location = trim(substr($line, 9));
            }
            if (in_array($status, [301,302,303,307,308], true)) {
                fclose($source);
                if ($location === '') throw new RuntimeException('GitHub вернул некорректное перенаправление.');
                $url = $location;
                continue;
            }
            if ($status !== 200) {
                fclose($source);
                throw new RuntimeException(match ($status) {
                    401,403 => 'GitHub отклонил запрос. Проверьте срок и права токена; также мог быть превышен лимит запросов.',
                    404 => 'Релизы недоступны. Проверьте, что токен имеет право Contents: read для репозитория Song-krd/origamica_calc.',
                    default => 'Не удалось получить данные GitHub (HTTP '.$status.').',
                });
            }
            $target = $destination === null ? null : @fopen($destination, 'wb');
            if ($destination !== null && $target === false) { fclose($source); throw new RuntimeException('Не удалось сохранить пакет обновления.'); }
            $body = ''; $size = 0;
            try {
                while (!feof($source)) {
                    $remaining = $deadline - microtime(true);
                    if ($remaining <= 0) throw new RuntimeException('Истекло время загрузки из GitHub.');
                    stream_set_timeout($source, max(1, (int)ceil($remaining)));
                    $chunk = fread($source, 65536);
                    if ($chunk === false || ($chunk === '' && !feof($source))) throw new RuntimeException('Загрузка из GitHub прервалась. Повторите попытку.');
                    $size += strlen($chunk);
                    if ($size > $limit) throw new RuntimeException('Ответ GitHub превышает допустимый размер.');
                    if ($target !== null) {
                        if (fwrite($target, $chunk) !== strlen($chunk)) throw new RuntimeException('Недостаточно места для пакета обновления.');
                    } else $body .= $chunk;
                }
                if (stream_get_meta_data($source)['timed_out'] ?? false) throw new RuntimeException('Истекло время загрузки из GitHub.');
            } finally {
                fclose($source);
                if (is_resource($target)) fclose($target);
            }
            return $body;
        }
        throw new RuntimeException('Слишком много перенаправлений при загрузке из GitHub.');
    }

    private function allowedHost(string $url): string
    {
        $p = parse_url($url);
        $host = strtolower((string)($p['host'] ?? ''));
        if (($p['scheme'] ?? '') !== 'https' || isset($p['user']) || isset($p['pass'])
            || (isset($p['port']) && $p['port'] !== 443) || isset($p['fragment'])
            || !in_array($host, ['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'], true)) {
            throw new RuntimeException('Недопустимый адрес загрузки обновления.');
        }
        return $host;
    }
}
