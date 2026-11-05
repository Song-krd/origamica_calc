<?php
declare(strict_types=1);

namespace CalcV2\Calculation\Digital;

use CalcV2\Configuration\ConfigRepository;
use RuntimeException;

final class DigitalConfig
{
    /** @var array<string,mixed> */
    private array $data;
    private int $versionId;
    private int $versionNo;

    public function __construct(?ConfigRepository $repository = null)
    {
        $repository ??= new ConfigRepository();
        $active = $repository->activeVersion();
        if (!$active) {
            throw new RuntimeException('Нет опубликованной конфигурации.');
        }
        $document = $repository->document((int)$active['id'], 'digital');
        $data = $document['data'] ?? null;
        if (!is_array($data)) {
            throw new RuntimeException('Конфигурация digital повреждена.');
        }
        $this->data = $data;
        $this->versionId = (int)$active['id'];
        $this->versionNo = (int)$active['version_no'];
    }

    /** @return array<string,mixed> */
    public function all(): array
    {
        return $this->data;
    }

    public function versionId(): int
    {
        return $this->versionId;
    }

    public function versionNo(): int
    {
        return $this->versionNo;
    }
}
