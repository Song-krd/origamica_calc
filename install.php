<?php
declare(strict_types=1);

use CalcV2\Bootstrap;
use CalcV2\Config\AppConfig;
use CalcV2\Install\Installer;

require_once __DIR__ . '/app/Bootstrap.php';
Bootstrap::boot(false);

if (AppConfig::isInstalled()) {
    header('Location: index.php');
    exit;
}

$error = null;
$requirements = Installer::requirements();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        Installer::install($_POST, $_FILES['config_file'] ?? null);
        header('Location: index.php?installed=1');
        exit;
    } catch (Throwable $e) {
        $error = $e->getMessage();
    }
}

function h(string $value): string { return htmlspecialchars($value, ENT_QUOTES, 'UTF-8'); }
?>
<!doctype html>
<html lang="ru">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Установка — Калькулятор V2</title>
    <link rel="stylesheet" href="assets/tailwind.css?v=<?= h(rawurlencode((string)(AppConfig::version()['version'] ?? 'dev'))) ?>">
    <link rel="stylesheet" href="assets/ui.css?v=<?= h(rawurlencode((string)(AppConfig::version()['version'] ?? 'dev'))) ?>">
    <link rel="stylesheet" href="assets/app.css?v=<?= h(rawurlencode((string)(AppConfig::version()['version'] ?? 'dev'))) ?>">
    <link rel="stylesheet" href="assets/forms.css?v=<?= h(rawurlencode((string)(AppConfig::version()['version'] ?? 'dev'))) ?>">
    <script src="assets/theme.js?v=<?= h(rawurlencode((string)(AppConfig::version()['version'] ?? 'dev'))) ?>"></script>
</head>
<body class="installer-body antialiased">
<main class="installer-shell">
    <section class="installer-card">
        <div class="brand-line">
            <div>
                <div class="eyebrow">Первичная установка</div>
                <h1>Калькулятор V2</h1>
                <p class="muted">Отдельный проект без CMS. Установщик создаст таблицы, импортирует текущую конфигурацию цифры и широкоформатной печати и задаст пароль административного режима.</p>
            </div>
            <span class="version-pill"><?= h((string)(AppConfig::version()['version'] ?? '2.5.46')) ?></span>
        </div>

        <h2>Проверка сервера</h2>
        <div class="requirements-grid">
            <?php foreach ($requirements as $label => $ok): ?>
                <div class="requirement <?= $ok ? 'ok' : 'bad' ?>">
                    <span><?= $ok ? '✓' : '×' ?></span>
                    <span><?= h($label) ?></span>
                </div>
            <?php endforeach; ?>
        </div>

        <?php if ($error): ?>
            <div class="alert alert-error"><?= h($error) ?></div>
        <?php endif; ?>

        <form method="post" enctype="multipart/form-data" class="install-form" autocomplete="off">
            <h2>Подключение к базе данных</h2>
            <div class="form-grid two">
                <label>Сервер БД
                    <input name="db_host" value="<?= h((string)($_POST['db_host'] ?? 'localhost')) ?>" required>
                </label>
                <label>Порт
                    <input name="db_port" type="number" value="<?= h((string)($_POST['db_port'] ?? '3306')) ?>" min="1" max="65535" required>
                </label>
                <label>Имя базы данных
                    <input name="db_name" value="<?= h((string)($_POST['db_name'] ?? 'calculator_v2')) ?>" required>
                </label>
                <label>Префикс таблиц
                    <input name="db_prefix" value="<?= h((string)($_POST['db_prefix'] ?? 'calc_')) ?>" pattern="[A-Za-z0-9_]*">
                </label>
                <label>Пользователь БД
                    <input name="db_user" value="<?= h((string)($_POST['db_user'] ?? '')) ?>" required>
                </label>
                <label>Пароль БД
                    <input name="db_password" type="password" value="">
                </label>
            </div>
            <p class="hint">Если базы нет, установщик создаст её. Для этого пользователю БД нужно право CREATE на указанную базу.</p>

            <h2>Конфигурация</h2>
            <label>Файл экспорта (необязательно)
                <input type="file" name="config_file" accept=".json,application/json">
            </label>
            <p class="hint">Выберите JSON из раздела «Конфигурация» на старом компьютере. Если оставить поле пустым, будут установлены стартовые цены.</p>

            <h2>Административный режим</h2>
            <div class="form-grid two">
                <p class="hint">Логин администратора — <strong>admin</strong>. Остальных сотрудников администратор добавит в «Системе → Пользователи».</p>
                <label>Пароль администратора
                    <input name="admin_password" type="password" minlength="8" required autocomplete="new-password">
                </label>
                <label>Повтор пароля
                    <input name="admin_password_confirm" type="password" minlength="8" required autocomplete="new-password">
                </label>
            </div>
            <p class="hint">Пользователей в системе нет. По умолчанию интерфейс работает как «Менеджер», а административный режим включается кнопкой и этим паролем.</p>

            <button class="btn primary wide" type="submit" <?= Installer::canInstall() ? '' : 'disabled' ?>>Установить проект</button>
        </form>
    </section>
</main>
</body>
</html>
