<?php
declare(strict_types=1);

namespace CalcV2\Configuration;

use CalcV2\Database;
use RuntimeException;

final class ConfigTransfer
{
    public const SCOPES = ['digital', 'wideformat', 'system', 'module_catalog', 'copy_templates'];
    /** Разделы, появившиеся позже базовых пяти. В экспорте присутствуют, но старые
     *  файлы без них импортируются: отсутствующий раздел переносится из активной версии. */
    public const OPTIONAL_SCOPES = ['laser'];
    private const FORMAT = 'origamica-config-v1';

    public static function export(): array
    {
        $active = (new ConfigRepository())->activeVersion();
        if (!$active) {
            throw new RuntimeException('Нет опубликованной конфигурации.');
        }
        // Read stored JSON as objects to preserve numeric keys and empty objects.
        $table = Database::table('config_documents');
        $query = Database::connection()->prepare("SELECT scope, data_json FROM `{$table}` WHERE version_id=?");
        $query->execute([$active['id']]);
        $documents = [];
        foreach ($query as $row) {
            $documents[$row['scope']] = json_decode($row['data_json'], false, 512, JSON_THROW_ON_ERROR);
        }
        self::validate($documents);
        return ['format' => self::FORMAT, 'revision' => (int)$active['version_no'], 'documents' => $documents];
    }

    public static function readUpload(?array $file): ?array
    {
        if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) {
            return null;
        }
        if ($file['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
            throw new RuntimeException('Не удалось загрузить конфигурацию. Проверьте размер файла и лимит загрузки PHP.');
        }
        $raw = file_get_contents($file['tmp_name'], false, null, 0, 8388609);
        if ($raw === false || strlen($raw) > 8388608) {
            throw new RuntimeException('Не удалось прочитать конфигурацию (максимум 8 МБ).');
        }
        return self::decode($raw);
    }

    public static function decode(string $raw): array
    {
        $bundle = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
        if (($bundle->format ?? null) !== self::FORMAT || !is_object($bundle->documents ?? null)) {
            throw new RuntimeException('Выберите JSON-файл экспорта конфигурации калькулятора.');
        }
        $documents = (array)$bundle->documents;
        self::validate($documents);
        return array_map(static fn(object $doc): string => json_encode($doc,
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $documents);
    }

    /** Validate an uploaded bundle without changing the working configuration. */
    public static function preview(array $documents): array
    {
        $repo = new ConfigRepository();
        $active = $repo->activeVersion();
        if (!$active || $repo->draftVersion()) {
            throw new RuntimeException('Завершите существующий черновик в разделе «Версии» перед импортом.');
        }
        $changes = [];
        foreach (self::SCOPES as $scope) {
            $data = json_decode($documents[$scope], true, 512, JSON_THROW_ON_ERROR);
            $current = $repo->document((int)$active['id'], $scope)['data'];
            if ($scope === 'digital') {
                $data = \CalcV2\Calculation\Digital\SheetOptions::normalize($data);
                $data['PRODUCTION_TIMES'] = \CalcV2\Calculation\Digital\ProductionTimes::rules($data);
                \CalcV2\Calculation\Digital\SheetOptions::validate($data);
            }
            // Missing root sections usually mean an incomplete or incompatible export.
            foreach ($current as $key => $value) {
                if ($scope === 'digital' && in_array($key, ['PRODUCTION_TIMES', 'SHEET_OPTIONS'], true)) continue;
                if (!array_key_exists($key, $data) || (is_array($value) && !is_array($data[$key]))) {
                    throw new RuntimeException("Повреждён раздел {$scope}: отсутствует или неверно задан {$key}.");
                }
            }
            if ($scope === 'wideformat') WideformatValidator::validate($data);
            self::validateStructure($data, $current, $scope);
            self::validateValues($data);
            $changes[] = ['scope' => $scope, 'changed' => $data != $current];
        }
        foreach (self::OPTIONAL_SCOPES as $scope) {
            if (!array_key_exists($scope, $documents)) {
                continue; // Старый файл без раздела: значение активной версии сохранится.
            }
            $data = json_decode($documents[$scope], true, 512, JSON_THROW_ON_ERROR);
            $current = null;
            try { $current = $this->document((int)$active['id'], $scope)['data']; } catch (\Throwable) {}
            if (is_array($current)) {
                self::validateStructure($data, $current, $scope);
            }
            self::validateValues($data);
            $changes[] = ['scope' => $scope, 'changed' => $data != $current];
        }
        return ['version_id' => (int)$active['id'], 'scopes' => $changes];
    }

    private static function validateStructure(array $data, array $reference, string $path): void
    {
        foreach ($data as $key => $value) {
            $expected = $reference[$key] ?? null;
            if ($expected === null) continue;
            $location = $path . '.' . $key;
            if (is_array($expected)) {
                if (!is_array($value)) throw new RuntimeException("Неверная структура {$location}.");
                self::validateStructure($value, $expected, $location);
            } elseif (is_bool($expected) && !is_bool($value)) {
                throw new RuntimeException("Ожидался переключатель в {$location}.");
            } elseif ((is_int($expected) || is_float($expected)) && !is_numeric($value)) {
                throw new RuntimeException("Ожидалось число в {$location}.");
            } elseif (is_string($expected) && !is_string($value)) {
                throw new RuntimeException("Ожидался текст в {$location}.");
            }
        }
        // Prices can contain new names or ranges, so check every leaf, not only existing keys.
        if (preg_match('/(?:PAPER_TYPES|PRINT_PRICES|price_m2|price_by_supplier)(?:\.|$)/', $path)) {
            foreach ($data as $value) {
                if (!is_array($value) && (!is_numeric($value) || (float)$value < 0)) {
                    throw new RuntimeException("Цена в {$path} должна быть неотрицательным числом.");
                }
            }
        }
    }

    private static function validateValues(mixed $value): void
    {
        if (is_array($value)) {
            foreach ($value as $child) self::validateValues($child);
        } elseif (is_float($value) && !is_finite($value)) {
            throw new RuntimeException('Конфигурация содержит некорректное число.');
        }
    }

    /** All five documents become active together. Old revision remains available for rollback. */
    public static function apply(array $documents, int $expectedVersion): array
    {
        self::preview($documents);
        $pdo = Database::connection();
        $versions = Database::table('config_versions');
        $docs = Database::table('config_documents');
        $pdo->beginTransaction();
        try {
            $active = $pdo->query("SELECT id FROM `{$versions}` WHERE status='published' ORDER BY version_no DESC LIMIT 1 FOR UPDATE")->fetchColumn();
            if ((int)$active !== $expectedVersion || (new ConfigRepository())->draftVersion()) {
                throw new RuntimeException('Прайс изменился после проверки файла. Выберите файл заново.');
            }
            $next = (int)$pdo->query("SELECT COALESCE(MAX(version_no),0)+1 FROM `{$versions}`")->fetchColumn();
            $pdo->prepare("INSERT INTO `{$versions}` (version_no,status,parent_version_id,note,created_at,published_at) VALUES (?,'published',?,'Импорт конфигурации',NOW(),NOW())")->execute([$next,$active]);
            $id = (int)$pdo->lastInsertId();
            $insert = $pdo->prepare("INSERT INTO `{$docs}` (version_id,scope,data_json,checksum,updated_at) VALUES (?,?,?,?,NOW())");
            foreach (self::SCOPES as $scope) {
                $json = $documents[$scope];
                $insert->execute([$id,$scope,$json,hash('sha256',$json)]);
            }
            // Необязательные разделы: берём из файла, иначе переносим из активной версии,
            // чтобы импорт старого файла не обнулял, например, прайс лазерной гравировки.
            $read = $pdo->prepare("SELECT data_json FROM `{$docs}` WHERE version_id=? AND scope=? LIMIT 1");
            foreach (self::OPTIONAL_SCOPES as $scope) {
                $json = $documents[$scope] ?? null;
                if ($json === null) {
                    $read->execute([$active, $scope]);
                    $existing = $read->fetchColumn();
                    if ($existing === false) continue;
                    $json = (string)$existing;
                }
                $insert->execute([$id,$scope,$json,hash('sha256',$json)]);
            }
            $pdo->prepare("UPDATE `{$versions}` SET status='archived' WHERE id=?")->execute([$active]);
            $pdo->commit();
            return ['version_id'=>$id,'version_no'=>$next];
        } catch (\Throwable $error) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $error;
        }
    }

    private static function validate(array $documents): void
    {
        if (array_diff(array_keys($documents), array_merge(self::SCOPES, self::OPTIONAL_SCOPES))) {
            throw new RuntimeException('Файл содержит неизвестные разделы конфигурации.');
        }
        foreach (self::SCOPES as $scope) {
            if (!is_object($documents[$scope] ?? null) || !get_object_vars($documents[$scope])) {
                throw new RuntimeException("Отсутствует или повреждён раздел «{$scope}».");
            }
        }
        foreach (self::OPTIONAL_SCOPES as $scope) {
            // Необязательный раздел либо отсутствует, либо должен быть непустым объектом.
            if (array_key_exists($scope, $documents) && (!is_object($documents[$scope]) || !get_object_vars($documents[$scope]))) {
                throw new RuntimeException("Повреждён раздел «{$scope}».");
            }
        }
    }
}
