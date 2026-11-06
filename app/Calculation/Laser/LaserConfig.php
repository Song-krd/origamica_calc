<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Laser;

use CalcV2\Configuration\ConfigRepository;
use RuntimeException;

/**
 * Прайс лазерной гравировки. Хранится как отдельный документ конфигурации (scope
 * «laser»). На установках, где документа ещё нет (обновление без повторного
 * засева), читается встроенный seed — модуль работает со стартовыми ценами, пока
 * администратор не опубликует свои. Номер редакции берётся у активной версии.
 */
final class LaserConfig
{
    /** @var array<string,mixed> */
    private array $data;
    private int $versionNo;

    public function __construct(?ConfigRepository $repository = null)
    {
        $repository ??= new ConfigRepository();
        $active = $repository->activeVersion();
        $this->versionNo = $active ? (int)$active['version_no'] : 0;

        $data = null;
        if ($active) {
            try {
                $document = $repository->document((int)$active['id'], 'laser');
                if (is_array($document['data'] ?? null)) {
                    $data = $document['data'];
                }
            } catch (\Throwable) {
                $data = null;
            }
        }
        $this->data = is_array($data) ? $data : self::seed();
    }

    /** @return array<string,mixed> */
    public function all(): array { return $this->data; }
    public function versionNo(): int { return $this->versionNo; }

    /** Встроенный стартовый прайс — используется как резерв при отсутствии документа. */
    public static function seed(): array
    {
        $path = dirname(__DIR__, 3) . '/database/seeds/laser.json';
        $json = is_file($path) ? (string)file_get_contents($path) : '';
        $data = $json !== '' ? json_decode($json, true) : null;
        if (!is_array($data)) {
            throw new RuntimeException('Не найден стартовый прайс лазерной гравировки.');
        }
        return $data;
    }
}
