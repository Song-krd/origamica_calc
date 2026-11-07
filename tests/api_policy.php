<?php
declare(strict_types=1);

// Таблица политик API должна совпадать с действиями api.php; админские действия
// сохраняют проверку прав и внутри обработчика (двойная защита).
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false);

use CalcV2\Http\ApiPolicy;

$source = (string)file_get_contents(dirname(__DIR__) . '/api.php');
$blocks = preg_split("/\n        (?=case ')/", $source);
array_shift($blocks);

$cases = [];
$pending = [];
foreach ($blocks as $block) {
    // Группа «case 'a': case 'b': { ... }» режется на части; тело есть только у последней.
    preg_match("/^case '([^']+)'/", $block, $m);
    $pending[] = $m[1];
    if (!str_contains($block, '{')) {
        continue;
    }
    foreach ($pending as $name) {
        $cases[$name] = $block;
    }
    $pending = [];
}
assert($pending === []);
assert(count($cases) > 40, 'не удалось разобрать api.php');

foreach (array_keys($cases) as $name) {
    assert(ApiPolicy::route($name) !== null, "действие {$name} есть в api.php, но не описано в ApiPolicy");
}
foreach (ApiPolicy::actions() as $name) {
    assert(isset($cases[$name]), "действие {$name} описано в ApiPolicy, но отсутствует в api.php");
    $route = ApiPolicy::route($name);
    assert(in_array($route['method'], ['GET', 'POST'], true));
    assert($route['csrf'] === ($route['method'] === 'POST' && $name !== 'access.login'), "CSRF для {$name}");
    if ($route['access'] === ApiPolicy::ADMIN) {
        assert(str_contains($cases[$name], 'requireAdmin'), "{$name}: нет проверки админа внутри обработчика");
    }
}

assert(ApiPolicy::route('no.such.action') === null);
foreach (['backup.restore', 'config.publish', 'update.apply', 'history.clear', 'users.save', 'users.list', 'config.export', 'audit.list'] as $name) {
    assert(ApiPolicy::route($name)['access'] === ApiPolicy::ADMIN, "{$name} должен быть админским");
}
foreach (['calculator.calculate', 'calculator.compare', 'proposal.calculate', 'account.change_password'] as $name) {
    assert(ApiPolicy::route($name)['access'] === ApiPolicy::APP);
}

echo "ApiPolicy OK\n";
