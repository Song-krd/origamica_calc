<?php
declare(strict_types=1);

namespace CalcV2\Http;

/**
 * Единая таблица политик API: метод, уровень доступа и CSRF для каждого действия.
 * Действие, которого нет в таблице, отклоняется (404). Новое действие в api.php
 * нужно сначала описать здесь — tests/api_policy.php следит за совпадением.
 *
 * Уровни: public — без входа; app — любой вошедший сотрудник; admin — только администратор.
 * CSRF обязателен для всех POST,
 * кроме действий с признаком nocsrf (вход по паролю доступа).
 */
final class ApiPolicy
{
    public const PUBLIC = 'public';
    public const APP = 'app';
    public const ADMIN = 'admin';

    /** @var array<string,array{0:string,1:string,2?:string}> действие => [метод, доступ, 'nocsrf'?] */
    private const ROUTES = [
        'access.status' => ['GET', self::PUBLIC],
        'access.login' => ['POST', self::PUBLIC, 'nocsrf'],
        'access.logout' => ['POST', self::APP],
        'status' => ['GET', self::APP],
        'auth.status' => ['GET', self::APP],
        'auth.switch_mode' => ['POST', self::APP],
        'auth.logout' => ['POST', self::APP],
        'account.change_password' => ['POST', self::APP],
        'users.list' => ['GET', self::ADMIN],
        'users.save' => ['POST', self::ADMIN],
        'module.catalog' => ['GET', self::APP],
        'copy.templates' => ['GET', self::APP],
        'calculator.meta' => ['GET', self::APP],
        'calculator.calculate' => ['POST', self::APP],
        'calculator.compare' => ['POST', self::APP],
        'proposal.calculate' => ['POST', self::APP],
        'proposal.save' => ['POST', self::APP],
        'history.save' => ['POST', self::APP],
        'history.list' => ['GET', self::APP],
        'history.get' => ['GET', self::APP],
        'history.recalculate' => ['GET', self::APP],
        'history.delete' => ['POST', self::ADMIN],
        'history.clear' => ['POST', self::ADMIN],
        'config.import_preview' => ['POST', self::ADMIN],
        'config.import_apply' => ['POST', self::ADMIN],
        'config.export' => ['GET', self::ADMIN],
        'config.versions' => ['GET', self::ADMIN],
        'config.create_draft' => ['POST', self::ADMIN],
        'config.discard_draft' => ['POST', self::ADMIN],
        'config.publish' => ['POST', self::ADMIN],
        'config.rollback' => ['POST', self::ADMIN],
        'config.document' => ['GET', self::ADMIN],
        'config.diff' => ['GET', self::ADMIN],
        'config.apply_document' => ['POST', self::ADMIN],
        'config.save_document' => ['POST', self::ADMIN],
        'system.diagnostics' => ['GET', self::ADMIN],
        'system.retention' => ['GET', self::ADMIN],
        'system.save_retention' => ['POST', self::ADMIN],
        'system.save_branding' => ['POST', self::ADMIN],
        'system.upload_favicon' => ['POST', self::ADMIN],
        'system.remove_favicon' => ['POST', self::ADMIN],
        'system.print_settings' => ['GET', self::ADMIN],
        'system.save_print_settings' => ['POST', self::ADMIN],
        'system.upload_print_logo' => ['POST', self::ADMIN],
        'system.remove_print_logo' => ['POST', self::ADMIN],
        'backup.list' => ['GET', self::ADMIN],
        'backup.download' => ['GET', self::ADMIN],
        'backup.create' => ['POST', self::ADMIN],
        'backup.delete' => ['POST', self::ADMIN],
        'backup.prune' => ['POST', self::ADMIN],
        'backup.restore' => ['POST', self::ADMIN],
        'backup.restore_upload' => ['POST', self::ADMIN],
        'update.check' => ['POST', self::ADMIN],
        'update.github_token' => ['POST', self::ADMIN],
        'update.github_disconnect' => ['POST', self::ADMIN],
        'update.github_apply' => ['POST', self::ADMIN],
        'update.apply' => ['POST', self::ADMIN],
        'audit.list' => ['GET', self::ADMIN],
    ];

    /** @return array{method:string,access:string,csrf:bool}|null */
    public static function route(string $action): ?array
    {
        $row = self::ROUTES[$action] ?? null;
        if ($row === null) {
            return null;
        }
        return ['method' => $row[0], 'access' => $row[1], 'csrf' => $row[0] === 'POST' && ($row[2] ?? '') !== 'nocsrf'];
    }

    /** @return list<string> */
    public static function actions(): array
    {
        return array_keys(self::ROUTES);
    }
}
