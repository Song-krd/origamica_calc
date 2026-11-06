<?php
declare(strict_types=1);

namespace CalcV2\Configuration;

use CalcV2\AuditLog;
use CalcV2\Database;
use RuntimeException;

final class ConfigVersionService
{
    public function __construct(private readonly ConfigRepository $repo = new ConfigRepository())
    {
    }

    public function createDraft(string $note = ''): array
    {
        $pdo = Database::connection();
        $table = Database::table('config_versions');
        $pdo->beginTransaction();
        try {
            $pdo->query("SELECT id FROM `{$table}` WHERE status='published' FOR UPDATE")->fetchAll();
            if ($this->repo->draftVersion()) {
                throw new RuntimeException('Уже существует черновик конфигурации.');
            }
            $active = $this->repo->activeVersion();
            if (!$active) {
                throw new RuntimeException('Нет опубликованной конфигурации.');
            }
            $next = (int)$pdo->query("SELECT COALESCE(MAX(`version_no`),0)+1 FROM `{$table}`")->fetchColumn();
            $stmt = $pdo->prepare("INSERT INTO `{$table}` (`version_no`,`status`,`parent_version_id`,`note`,`created_at`) VALUES (?,'draft',?,?,NOW())");
            $stmt->execute([$next, (int)$active['id'], $note]);
            $id = (int)$pdo->lastInsertId();
            $this->repo->cloneDocuments((int)$active['id'], $id);
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
        AuditLog::write('admin', 'config_draft_created', ['version' => $next]);
        return ['id' => $id, 'version_no' => $next];
    }

    public function publish(int $draftId, string $note = ''): array
    {
        $pdo = Database::connection();
        $table = Database::table('config_versions');
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("SELECT * FROM `{$table}` WHERE `id`=? FOR UPDATE");
            $stmt->execute([$draftId]);
            $draft = $stmt->fetch();
            if (!$draft || $draft['status'] !== 'draft') {
                throw new RuntimeException('Черновик не найден.');
            }
            if ($note === '' && trim((string)$draft['note']) === '') {
                $active = $this->repo->activeVersion();
                $diff = $active ? $this->repo->diffVersions((int)$active['id'], $draftId) : ['changes' => []];
                $note = ConfigRepository::describeChanges($diff['changes'], 'Публикация черновика');
            }
            $pdo->exec("UPDATE `{$table}` SET `status`='archived' WHERE `status`='published'");
            $stmt = $pdo->prepare("UPDATE `{$table}` SET `status`='published',`published_at`=NOW(),`note`=? WHERE `id`=?");
            $stmt->execute([$note !== '' ? $note : $draft['note'], $draftId]);
            $pdo->commit();
            AuditLog::write('admin', 'config_published', ['version' => (int)$draft['version_no']]);
            return ['version_no' => (int)$draft['version_no']];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function rollbackTo(int $sourceVersionId, string $note = ''): array
    {
        $pdo = Database::connection();
        $table = Database::table('config_versions');
        $stmt = $pdo->prepare("SELECT * FROM `{$table}` WHERE `id`=? LIMIT 1");
        $stmt->execute([$sourceVersionId]);
        $source = $stmt->fetch();
        if (!$source) {
            throw new RuntimeException('Версия для отката не найдена.');
        }
        if ($this->repo->draftVersion()) {
            throw new RuntimeException('Сначала удалите или опубликуйте существующий черновик.');
        }
        $next = (int)$pdo->query("SELECT COALESCE(MAX(`version_no`),0)+1 FROM `{$table}`")->fetchColumn();
        $active = $this->repo->activeVersion();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("INSERT INTO `{$table}` (`version_no`,`status`,`parent_version_id`,`note`,`created_at`,`published_at`) VALUES (?,'published',?,?,NOW(),NOW())");
            $rollbackNote = $note !== '' ? $note : 'Откат к конфигурации v' . (int)$source['version_no'];
            $stmt->execute([$next, $sourceVersionId, $rollbackNote]);
            $newId = (int)$pdo->lastInsertId();
            $this->repo->cloneDocuments($sourceVersionId, $newId);
            if ($active) {
                $stmt = $pdo->prepare("UPDATE `{$table}` SET `status`='archived' WHERE `id`=?");
                $stmt->execute([(int)$active['id']]);
            }
            $pdo->commit();
            AuditLog::write('admin', 'config_rollback', ['source_version' => (int)$source['version_no'], 'new_version' => $next]);
            return ['version_no' => $next];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public function discardDraft(int $draftId): void
    {
        $pdo = Database::connection();
        $table = Database::table('config_versions');
        $stmt = $pdo->prepare("DELETE FROM `{$table}` WHERE `id`=? AND `status`='draft'");
        $stmt->execute([$draftId]);
        if ($stmt->rowCount() < 1) {
            throw new RuntimeException('Черновик не найден.');
        }
        AuditLog::write('admin', 'config_draft_discarded', ['id' => $draftId]);
    }
}
