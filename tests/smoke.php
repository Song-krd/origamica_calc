<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false);

$version = \CalcV2\Config\AppConfig::version();
assert(isset($version['version']));
assert(isset($version['schema_version']));

$requirements = \CalcV2\Install\Installer::requirements();
assert(isset($requirements['PHP >= 8.1']));

echo "Smoke OK\n";
