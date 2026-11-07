<?php
declare(strict_types=1);

use CalcV2\AuditLog;
use CalcV2\Backup\BackupService;
use CalcV2\Calculation\CalculationService;
use CalcV2\Calculation\ComparisonService;
use CalcV2\Calculation\HistoryService;
use CalcV2\Calculation\ProposalException;
use CalcV2\Calculation\ProposalService;
use CalcV2\Bootstrap;
use CalcV2\Configuration\ConfigRepository;
use CalcV2\Configuration\ConfigVersionService;
use CalcV2\Http\ApiPolicy;
use CalcV2\Http\JsonResponse;
use CalcV2\Http\Request;
use CalcV2\Security\AdminAccess;
use CalcV2\Security\AppAccess;
use CalcV2\Security\Auth;
use CalcV2\Security\UserService;
use CalcV2\Security\Csrf;
use CalcV2\SystemService;
use CalcV2\Update\UpdateService;
use CalcV2\Update\GitHubUpdater;

require_once __DIR__ . '/app/Bootstrap.php';
Bootstrap::boot(true);

$action = Request::action();
$input = Request::input();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

try {
    $route = ApiPolicy::route($action);
    // Пароль доступа проверяется раньше всего, чтобы аноним не узнавал, какие действия существуют.
    if (($route['access'] ?? null) !== ApiPolicy::PUBLIC && !AppAccess::isAllowed()) {
        JsonResponse::error('Требуется пароль доступа к калькулятору.', 401);
    }
    if ($route === null) {
        JsonResponse::error('Неизвестное действие API.', 404);
    }
    if ($method !== $route['method']) {
        JsonResponse::error('Метод не поддерживается.', 405);
    }
    if ($route['csrf'] && !Csrf::validate(Csrf::fromRequest($input))) {
        JsonResponse::error('Недействительный CSRF-токен.', 419);
    }
    if ($route['access'] === ApiPolicy::ADMIN) {
        AdminAccess::requireAdmin();
    }

    if (in_array($action, ['history.list', 'history.save', 'backup.list', 'backup.create'], true)) {
        (new SystemService())->applyRetention();
    }

    switch ($action) {
        case 'access.status':
            JsonResponse::ok(['enabled' => AppAccess::isProtectionEnabled(), 'allowed' => AppAccess::isAllowed()]);

        case 'access.login': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $remember = filter_var($input['remember'] ?? false, FILTER_VALIDATE_BOOLEAN);
            if (!AppAccess::login((string)($input['login'] ?? ''), (string)($input['password'] ?? ''), $remember)) {
                JsonResponse::error('Неверный логин или пароль.', 403);
            }
            JsonResponse::ok(['allowed' => true, 'access' => AdminAccess::status(), 'csrf' => Csrf::token()]);
        }

        case 'access.logout':
            AppAccess::logout();
            JsonResponse::ok(['allowed' => false]);

        case 'status': {
            $system = (new SystemService())->status();
            $repo = new ConfigRepository();
            JsonResponse::ok([
                'system' => $system,
                'access' => AdminAccess::status(),
                'csrf' => Csrf::token(),
                'modules' => $repo->publicModuleCatalog(),
            ]);
        }

        case 'auth.status':
            JsonResponse::ok(['access' => AdminAccess::status(), 'csrf' => Csrf::token()]);

        case 'auth.switch_mode': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            AdminAccess::setViewMode((string)($input['mode'] ?? ''));
            JsonResponse::ok(['access' => AdminAccess::status()]);
        }

        case 'auth.logout':
            AdminAccess::logout();
            JsonResponse::ok(['access' => AdminAccess::status()]);

        case 'account.change_password': {
            Auth::changeOwnPassword(
                (string)($input['current_password'] ?? ''),
                (string)($input['new_password'] ?? ''),
                (string)($input['new_password_confirm'] ?? '')
            );
            JsonResponse::ok();
        }

        case 'users.list': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['users' => (new UserService())->list()]);
        }

        case 'users.save': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['user' => (new UserService())->save($input)]);
        }

        case 'module.catalog':
            JsonResponse::ok(['modules' => (new ConfigRepository())->publicModuleCatalog()]);

        case 'copy.templates':
            JsonResponse::ok(['templates' => (new ConfigRepository())->publicCopyTemplates(AdminAccess::isAdmin())]);

        case 'calculator.meta': {
            $module = (string)($_GET['module'] ?? '');
            JsonResponse::ok(['meta' => (new CalculationService())->meta($module, AdminAccess::isAdmin())]);
        }

        case 'calculator.calculate': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $module = (string)($input['module'] ?? '');
            $params = $input['params'] ?? null;
            if (!is_array($params)) {
                JsonResponse::error('Поле params должно содержать параметры расчёта.', 422);
            }
            $result = (new CalculationService())->calculate($module, $params, AdminAccess::isAdmin());
            JsonResponse::ok(['result' => $result]);
        }

        case 'calculator.compare': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $params = $input['params'] ?? null;
            if (!is_array($params)) {
                JsonResponse::error('Поле params должно содержать параметры расчёта.', 422);
            }
            // Variants are separate server calculations; the manager never gets the cost block.
            JsonResponse::ok(['comparison' => (new ComparisonService())->compare((string)($input['module'] ?? ''), $params, $input['quantities'] ?? null, AdminAccess::isAdmin())]);
        }

        case 'proposal.calculate': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $expected = isset($input['expected']) && is_array($input['expected']) ? $input['expected'] : null;
            JsonResponse::ok(['proposal' => (new ProposalService())->calculate($input['items'] ?? null, AdminAccess::isAdmin(), $expected, (string)($input['title'] ?? ''))]);
        }

        case 'proposal.save': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $window = time() - 600;
            $_SESSION['history_save_log'] = array_values(array_filter((array)($_SESSION['history_save_log'] ?? []), static fn($t) => is_int($t) && $t > $window));
            if (count($_SESSION['history_save_log']) >= 60) {
                JsonResponse::error('Слишком много сохранений подряд. Повторите через несколько минут.', 429);
            }
            $_SESSION['history_save_log'][] = time();
            try {
                JsonResponse::ok(['saved' => (new ProposalService())->save($input, AdminAccess::isAdmin())]);
            } catch (ProposalException $e) {
                JsonResponse::error($e->getMessage(), $e->status, $e->details);
            }
        }

        case 'config.import_preview': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') JsonResponse::error('Метод не поддерживается.', 405);
            unset($_SESSION['config_import']);
            $documents = \CalcV2\Configuration\ConfigTransfer::readUpload($_FILES['config_file'] ?? null);
            if (!$documents) JsonResponse::error('Выберите файл конфигурации.', 422);
            $preview = \CalcV2\Configuration\ConfigTransfer::preview($documents);
            $token = bin2hex(random_bytes(24));
            $_SESSION['config_import'] = ['documents'=>$documents,'version_id'=>$preview['version_id'],'token'=>$token,'expires'=>time()+600];
            JsonResponse::ok(['preview'=>$preview,'token'=>$token]);
        }

        case 'config.import_apply': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') JsonResponse::error('Метод не поддерживается.', 405);
            $pending = $_SESSION['config_import'] ?? null;
            if (!$pending || $pending['expires'] < time() || !hash_equals($pending['token'], (string)($input['token'] ?? ''))) {
                JsonResponse::error('Проверка файла устарела. Выберите файл заново.', 409);
            }
            $result = \CalcV2\Configuration\ConfigTransfer::apply($pending['documents'], $pending['version_id']);
            unset($_SESSION['config_import']);
            AuditLog::write('admin','config_imported',$result);
            JsonResponse::ok($result);
        }

        case 'config.export': {
            AdminAccess::requireAdmin();
            $bundle = \CalcV2\Configuration\ConfigTransfer::export();
            $json = json_encode($bundle, JSON_THROW_ON_ERROR | JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store');
            header('Content-Disposition: attachment; filename="calculator-config-v' . $bundle['revision'] . '.json"');
            echo $json;
            exit;
        }

        case 'config.versions': {
            AdminAccess::requireAdmin();
            $repo = new ConfigRepository();
            JsonResponse::ok([
                'active' => $repo->activeVersion(),
                'draft' => $repo->draftVersion(),
                'versions' => $repo->versions(),
            ]);
        }

        case 'config.create_draft': {
            AdminAccess::requireAdmin();
            $row = (new ConfigVersionService())->createDraft((string)($input['note'] ?? ''));
            JsonResponse::ok(['draft' => $row]);
        }

        case 'config.discard_draft': {
            AdminAccess::requireAdmin();
            (new ConfigVersionService())->discardDraft((int)($input['id'] ?? 0));
            JsonResponse::ok();
        }

        case 'config.publish': {
            AdminAccess::requireAdmin();
            $row = (new ConfigVersionService())->publish((int)($input['id'] ?? 0), (string)($input['note'] ?? ''));
            JsonResponse::ok(['published' => $row]);
        }

        case 'config.rollback': {
            AdminAccess::requireAdmin();
            $row = (new ConfigVersionService())->rollbackTo((int)($input['source_id'] ?? 0), (string)($input['note'] ?? ''));
            JsonResponse::ok(['published' => $row]);
        }

        case 'config.document': {
            AdminAccess::requireAdmin();
            $versionId = (int)($_GET['version_id'] ?? 0);
            $scope = (string)($_GET['scope'] ?? '');
            $repo = new ConfigRepository();
            JsonResponse::ok([
                'document' => $repo->document($versionId, $scope),
                'scopes' => $repo->scopes($versionId),
            ]);
        }

        case 'config.diff': {
            AdminAccess::requireAdmin();
            $baseId = (int)($_GET['base_id'] ?? 0);
            $targetId = (int)($_GET['target_id'] ?? 0);
            if ($targetId < 1) {
                JsonResponse::error('Не указана версия для сравнения.', 422);
            }
            if ($baseId < 1) {
                $active = (new ConfigRepository())->activeVersion();
                $baseId = (int)($active['id'] ?? 0);
            }
            if ($baseId < 1) {
                JsonResponse::error('Не найдена базовая опубликованная версия.', 422);
            }
            $diff = (new ConfigRepository())->diffVersions($baseId, $targetId);
            JsonResponse::ok(['diff' => $diff, 'summary' => ConfigRepository::describeChanges($diff['changes'])]);
        }

        case 'config.apply_document':
        case 'config.save_document': {
            AdminAccess::requireAdmin();
            $versionId = (int)($input['version_id'] ?? 0);
            $scope = (string)($input['scope'] ?? '');
            $data = $input['data'] ?? null;
            if (!is_array($data)) {
                JsonResponse::error('Поле data должно содержать JSON-объект.', 422);
            }
            $result = (new ConfigRepository())->saveDocument($versionId, $scope, $data, (string)($input['checksum'] ?? ''), $action === 'config.apply_document');
            if (!empty($result['conflict'])) {
                JsonResponse::error('Раздел изменён. Сравните версии перед сохранением.', 409, ['changes' => $result['changes']]);
            }
            AuditLog::write('admin', 'config_document_saved', ['version_id' => $result['version_id'], 'scope' => $scope, 'checksum' => $result['checksum']]);
            JsonResponse::ok($result);
        }

        case 'system.diagnostics': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['diagnostics' => (new SystemService())->diagnostics()]);
        }

        case 'system.save_branding': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $branding = (new SystemService())->saveBranding(
                (string)($input['title'] ?? ''),
                (string)($input['subtitle'] ?? ''),
                (string)($input['theme'] ?? 'light'),
                (string)($input['accent'] ?? 'blue')
            );
            JsonResponse::ok(['branding' => $branding]);
        }

        case 'system.upload_favicon': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $file = $_FILES['favicon'] ?? null;
            if (!is_array($file)) {
                JsonResponse::error('Файл favicon не передан.', 422);
            }
            JsonResponse::ok(['branding' => (new SystemService())->saveFavicon($file)]);
        }

        case 'system.remove_favicon': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            JsonResponse::ok(['branding' => (new SystemService())->removeFavicon()]);
        }

        case 'system.print_settings': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['print' => (new SystemService())->printSettings()]);
        }

        case 'system.save_print_settings': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['print' => (new SystemService())->savePrintSettings(
                (string)($input['company'] ?? ''),
                (string)($input['details'] ?? ''),
                (string)($input['footer'] ?? '')
            )]);
        }

        case 'system.upload_print_logo': {
            AdminAccess::requireAdmin();
            $file = $_FILES['logo'] ?? null;
            if (!is_array($file)) {
                JsonResponse::error('Файл логотипа не передан.', 422);
            }
            JsonResponse::ok(['print' => (new SystemService())->savePrintLogo($file)]);
        }

        case 'system.remove_print_logo': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['print' => (new SystemService())->removePrintLogo()]);
        }

        case 'backup.list': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['backups' => (new BackupService())->list()]);
        }

        case 'backup.create': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['backup' => (new BackupService())->create('manual')]);
        }

        case 'backup.delete': {
            AdminAccess::requireAdmin();
            (new BackupService())->delete((int)($input['id'] ?? 0));
            JsonResponse::ok();
        }

        case 'backup.prune': {
            AdminAccess::requireAdmin();
            $days = (int)($input['older_than_days'] ?? 0);
            if ($days < 1 || $days > 3650) {
                JsonResponse::error('Укажите возраст копий от 1 до 3650 дней.', 422);
            }
            JsonResponse::ok(['deleted' => (new BackupService())->prune($days, SystemService::BACKUP_KEEP_LATEST), 'kept_latest' => SystemService::BACKUP_KEEP_LATEST]);
        }

        case 'backup.restore': {
            AdminAccess::requireAdmin();
            $service = new BackupService();
            $safety = $service->create('pre-restore');
            $service->restoreById((int)($input['id'] ?? 0));
            JsonResponse::ok(['safety_backup' => $safety]);
        }

        case 'backup.restore_upload': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $upload = $_FILES['backup'] ?? null;
            if (!is_array($upload)) {
                JsonResponse::error('Не выбран ZIP-архив резервной копии.', 422);
            }
            $service = new BackupService();
            $stored = $service->storeUploadedArchive($upload);
            $safety = $service->create('pre-import-restore');
            $service->restoreFromPath((string)$stored['path']);
            AuditLog::write('admin', 'backup_uploaded_restored', [
                'file' => $stored['file_name'],
                'source_app_version' => $stored['manifest']['app_version'] ?? null,
                'source_config_version' => $stored['manifest']['config_version'] ?? null,
                'safety_backup' => $safety['file_name'] ?? null,
            ]);
            JsonResponse::ok(['restored' => [
                'file_name' => $stored['file_name'],
                'manifest' => $stored['manifest'],
            ], 'safety_backup' => $safety]);
        }

        case 'backup.download': {
            AdminAccess::requireAdmin();
            $path = (new BackupService())->pathById((int)($_GET['id'] ?? 0));
            header('Content-Type: application/zip');
            header('Content-Disposition: attachment; filename="' . basename($path) . '"');
            header('Content-Length: ' . filesize($path));
            header('Cache-Control: no-store');
            readfile($path);
            exit;
        }

        case 'update.check':
        case 'update.github_token':
        case 'update.github_disconnect':
        case 'update.github_apply': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') JsonResponse::error('Метод не поддерживается.', 405);
            $updater = new GitHubUpdater();
            if ($action === 'update.github_token') {
                $updater->saveToken((string)($input['token'] ?? ''));
                JsonResponse::ok(['saved'=>true]);
            }
            if ($action === 'update.github_disconnect') {
                $updater->disconnect();
                JsonResponse::ok(['disconnected'=>true]);
            }
            if ($action === 'update.github_apply') {
                @set_time_limit(180);
                JsonResponse::ok(['update'=>$updater->install((string)($input['version'] ?? ''))]);
            }
            JsonResponse::ok(['updates'=>$updater->check(filter_var($input['force'] ?? false, FILTER_VALIDATE_BOOLEAN))]);
        }

        case 'update.apply': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $upload = $_FILES['package'] ?? null;
            if (!is_array($upload)) {
                JsonResponse::error('Не выбран ZIP-пакет обновления.', 422);
            }
            $result = (new UpdateService())->applyUploaded($upload);
            JsonResponse::ok(['update' => $result]);
        }

        case 'history.save': {
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $params = $input['params'] ?? null;
            if (!is_array($params)) {
                JsonResponse::error('Поле params должно содержать параметры расчёта.', 422);
            }
            // Ограничение частоты: защита таблицы истории от засорения одной сессией.
            $window = time() - 600;
            $_SESSION['history_save_log'] = array_values(array_filter((array)($_SESSION['history_save_log'] ?? []), static fn($t) => is_int($t) && $t > $window));
            if (count($_SESSION['history_save_log']) >= 60) {
                JsonResponse::error('Слишком много сохранений подряд. Повторите через несколько минут.', 429);
            }
            $_SESSION['history_save_log'][] = time();
            $saved = (new HistoryService())->save((string)($input['module'] ?? ''), $params, (string)($input['text'] ?? ''), AdminAccess::isAdmin(), (string)($input['comment'] ?? ''));
            JsonResponse::ok(['saved' => $saved]);
        }

        case 'history.list': {
            JsonResponse::ok((new HistoryService())->list((string)($_GET['q'] ?? ''), (string)($_GET['module'] ?? ''), (int)($_GET['page'] ?? 1), ($_GET['mine'] ?? '') === '1', (string)($_GET['from'] ?? ''), (string)($_GET['to'] ?? '')));
        }

        case 'history.get': {
            JsonResponse::ok(['item' => (new HistoryService())->get((int)($_GET['id'] ?? 0), AdminAccess::isAdmin())]);
        }

        case 'history.recalculate': {
            JsonResponse::ok(['comparison' => (new HistoryService())->recalculate((int)($_GET['id'] ?? 0), AdminAccess::isAdmin())]);
        }

        case 'history.delete': {
            AdminAccess::requireAdmin();
            (new HistoryService())->delete((int)($input['id'] ?? 0));
            JsonResponse::ok();
        }

        case 'history.clear': {
            AdminAccess::requireAdmin();
            $days = max(0, (int)($input['older_than_days'] ?? 0));
            $deleted = (new HistoryService())->clear($days);
            AuditLog::write('admin', 'history_cleared', ['older_than_days' => $days, 'deleted' => $deleted]);
            JsonResponse::ok(['deleted' => $deleted]);
        }

        case 'system.retention': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['retention' => (new SystemService())->retentionSettings()]);
        }

        case 'system.save_retention': {
            AdminAccess::requireAdmin();
            if ($method !== 'POST') {
                JsonResponse::error('Метод не поддерживается.', 405);
            }
            $system = new SystemService();
            $retention = $system->saveRetention((int)($input['history_days'] ?? 0), (int)($input['backup_days'] ?? 0));
            $system->applyRetention();
            JsonResponse::ok(['retention' => $retention]);
        }

        case 'audit.list': {
            AdminAccess::requireAdmin();
            JsonResponse::ok(['events' => (new SystemService())->audit((int)($_GET['limit'] ?? 100))]);
        }

        default:
            JsonResponse::error('Неизвестное действие API.', 404);
    }
} catch (\CalcV2\Security\LoginLockedException $e) {
    header('Retry-After: ' . max(1, $e->secondsLeft));
    JsonResponse::error($e->getMessage(), 429, ['retry_after' => $e->secondsLeft]);
} catch (PDOException $e) {
    // PDOException наследует RuntimeException; текст SQL-ошибки клиенту показывать нельзя.
    error_log('[Calculator V2] ' . $e->getMessage() . "\n" . $e->getTraceAsString());
    JsonResponse::error('Внутренняя ошибка сервера.', 500);
} catch (RuntimeException $e) {
    JsonResponse::error($e->getMessage(), 422);
} catch (Throwable $e) {
    error_log('[Calculator V2] ' . $e->getMessage() . "\n" . $e->getTraceAsString());
    JsonResponse::error('Внутренняя ошибка сервера.', 500);
}
