<?php
declare(strict_types=1);

use CalcV2\Bootstrap;
use CalcV2\Config\AppConfig;
use CalcV2\SystemService;
use CalcV2\Security\AppAccess;

require_once __DIR__ . '/app/Bootstrap.php';
Bootstrap::boot(true);
$version = AppConfig::version();
$assetVersion = rawurlencode((string)($version['version'] ?? 'dev'));
$systemService = new SystemService();
$branding = $systemService->branding();
$siteAccessError = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['site_access_password'])) {
    $remember = isset($_POST['site_access_remember']) && $_POST['site_access_remember'] === '1';
    try {
        if (AppAccess::login((string)$_POST['site_access_password'], $remember)) {
            header('Location: ' . strtok((string)($_SERVER['REQUEST_URI'] ?? 'index.php'), '?'));
            exit;
        }
        $siteAccessError = 'Неверный пароль доступа.';
    } catch (\CalcV2\Security\LoginLockedException $e) {
        http_response_code(429);
        $siteAccessError = $e->getMessage();
    }
}
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
$theme = htmlspecialchars((string)($branding['theme'] ?? 'light'), ENT_QUOTES, 'UTF-8');
$accent = htmlspecialchars((string)($branding['accent'] ?? 'blue'), ENT_QUOTES, 'UTF-8');
$brandTitle = htmlspecialchars((string)($branding['title'] ?? 'Калькулятор V2'), ENT_QUOTES, 'UTF-8');
$brandSubtitle = htmlspecialchars((string)($branding['subtitle'] ?? ''), ENT_QUOTES, 'UTF-8');
$favicon = (string)($branding['favicon'] ?? '');
?>
<!doctype html>
<html lang="ru" data-theme="<?= $theme ?>" data-accent="<?= $accent ?>">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= $brandTitle ?></title>
    <?php if ($favicon !== ''): ?><link rel="icon" href="<?= htmlspecialchars($favicon, ENT_QUOTES, 'UTF-8') ?>"><?php endif; ?>
    <script>if(document.documentElement.dataset.theme==='system'){document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}</script>
    <style>html{background:#f8fafc}html[data-theme="dark"]{background:#020617}</style>
    <script src="assets/theme.js?v=<?= $assetVersion ?>"></script>
    <link rel="preload" href="assets/fonts/inter-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="assets/tailwind.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/ui.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/app.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/calendar-workspace.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/calendar-results.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/modules-workspace.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/modules-results.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/sheet-workspace.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/unified-workspaces.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/number-stepper.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/forms.css?v=<?= $assetVersion ?>">
    <link rel="stylesheet" href="assets/admin.css?v=<?= $assetVersion ?>">
    <script defer src="assets/calendar-results.js?v=<?= $assetVersion ?>"></script>
    <script defer src="assets/modules-workspace.js?v=<?= $assetVersion ?>"></script>
    <script defer src="assets/modules-results.js?v=<?= $assetVersion ?>"></script>
    <script defer src="assets/unified-workspaces.js?v=<?= $assetVersion ?>"></script>
    <script defer src="assets/sheet-workspace.js?v=<?= $assetVersion ?>"></script>
    <script defer src="assets/topbar-clock.js?v=<?= $assetVersion ?>"></script>
</head>
<body class="antialiased">
<?php if (!AppAccess::isAllowed()): ?>
<div class="access-gate-shell">
    <div class="access-gate-card">
        <div class="brand access-gate-brand">
            <div class="brand-mark">C2</div>
            <div><div class="brand-title"><?= $brandTitle ?></div><?php if ($brandSubtitle !== ''): ?><div class="brand-subtitle"><?= $brandSubtitle ?></div><?php endif; ?></div>
        </div>
        <div class="eyebrow">Закрытый доступ</div>
        <h1>Вход в калькулятор</h1>
        <p class="muted">Введите пароль доступа, выданный сотрудникам.</p>
        <?php if ($siteAccessError !== ''): ?><div class="alert alert-error"><?= htmlspecialchars($siteAccessError, ENT_QUOTES, 'UTF-8') ?></div><?php endif; ?>
        <form method="post" class="stack-form">
            <label>Пароль<input name="site_access_password" type="password" required autofocus autocomplete="current-password"></label>
            <label class="remember-login-row"><input name="site_access_remember" type="checkbox" value="1"><span><strong>Запомнить вход</strong><small>На этом устройстве на 30 дней</small></span></label>
            <button class="btn primary wide" type="submit">Войти</button>
        </form>
    </div>
</div>
</body></html>
<?php exit; endif; ?>
<div id="app" class="app-shell">
    <header class="topbar">
        <button id="navToggle" class="icon-btn nav-toggle" type="button" aria-controls="appSidebar" aria-expanded="false" aria-label="Открыть меню"><span data-icon="menu" data-icon-size="20"></span></button>
        <div class="brand">
            <div class="brand-mark" aria-hidden="true">C2</div>
            <div>
                <div class="brand-title"><?= $brandTitle ?></div>
                <?php if ($brandSubtitle !== ''): ?><div class="brand-subtitle"><?= $brandSubtitle ?></div><?php endif; ?>
            </div>
        </div>
        <div class="topbar-actions">
            <div class="topbar-metadata" aria-label="Прайс, дата, время и версия">
                <span id="configVersionBadge" class="topbar-meta-item" data-price-badge>Дата прайса не указана</span>
                <span class="topbar-meta-item"><time id="topbarCurrentTime">--:--:--</time> · <time id="topbarCurrentDate">--.--.----</time></span>
                <span class="topbar-meta-item">v<?= htmlspecialchars((string)($version['version'] ?? ''), ENT_QUOTES, 'UTF-8') ?></span>
            </div>
            <div class="mode-control">
                <button id="accessButton" class="mode-pill" type="button" data-mode="guest" aria-haspopup="false">
                    <span class="mode-pill-dot" aria-hidden="true"></span>
                    <span id="accessButtonLabel">Менеджер</span>
                    <span id="accessButtonAction" class="mode-pill-action">· Войти</span>
                    <span id="accessButtonChevron" data-icon="chevronDown" data-icon-size="16" hidden></span>
                </button>
                <div id="modeMenu" class="ds-menu mode-menu" role="menu" aria-labelledby="accessButton" hidden>
                    <div class="ds-menu-label">Режим работы</div>
                    <button id="switchToManager" class="ds-menu-item" type="button" role="menuitemradio" aria-checked="false">
                        <span data-icon="user"></span><span><span>Менеджер</span><small>Без себестоимости и настроек</small></span><span class="ds-menu-check" data-icon="check"></span>
                    </button>
                    <button id="switchToAdmin" class="ds-menu-item" type="button" role="menuitemradio" aria-checked="false">
                        <span data-icon="shield"></span><span><span>Администратор</span><small>Детализация и доступ к настройкам</small></span><span class="ds-menu-check" data-icon="check"></span>
                    </button>
                    <div class="ds-menu-sep" role="separator"></div>
                    <button id="adminLogoutButton" class="ds-menu-item is-danger" type="button" role="menuitem"><span data-icon="logout"></span>Выйти из админки</button>
                </div>
            </div>
        </div>
    </header>

    <div class="layout">
        <div id="sidebarBackdrop" class="sidebar-backdrop" hidden></div>
        <aside id="appSidebar" class="sidebar" aria-label="Меню">
            <div class="sidebar-head">
                <div class="brand"><div class="brand-mark" aria-hidden="true">C2</div><div class="brand-title"><?= $brandTitle ?></div></div>
                <button id="navClose" class="icon-btn" type="button" aria-label="Закрыть меню"><span data-icon="close" data-icon-size="20"></span></button>
            </div>
            <div class="sidebar-main">
                <nav id="nav" class="sidebar-nav" aria-label="Основное">
                    <button class="nav-item active" data-view="home" type="button"><span data-icon="home"></span>Главная</button>
                    <button class="nav-item" data-view="history" type="button"><span data-icon="history"></span>История расчётов</button>
                </nav>

                <div id="sidebarModules" class="sidebar-modules" aria-label="Калькуляторы"></div>

                <div class="sidebar-section admin-only hidden">
                    <div class="sidebar-section-title">Администрирование</div>
                    <nav class="sidebar-nav" aria-label="Администрирование">
                        <button class="nav-item" data-view="config" type="button"><span data-icon="config"></span>Конфигурация</button>
                        <button class="nav-item" data-view="versions" type="button"><span data-icon="versions"></span>Версии</button>
                        <button class="nav-item" data-view="backups" type="button"><span data-icon="backups"></span>Резервные копии</button>
                        <button class="nav-item" data-view="updates" type="button"><span data-icon="updates"></span>Обновление</button>
                        <button class="nav-item" data-view="system" type="button"><span data-icon="system"></span>Система</button>
                    </nav>
                </div>
            </div>
            <div class="sidebar-footer">
                <span data-price-badge>Дата прайса не указана</span>
                <span>Версия <strong><?= htmlspecialchars((string)($version['version'] ?? ''), ENT_QUOTES, 'UTF-8') ?></strong></span>
            </div>
        </aside>

        <main class="content">
            <div id="flash"></div>

            <section class="view" id="view-home" aria-labelledby="homeTitle">
                <div class="home-dashboard">
                    <header class="page-head">
                        <div>
                            <div class="eyebrow"><?= $brandTitle ?></div>
                            <h1 id="homeTitle">Рабочая панель</h1>
                            <p>Калькуляторы полиграфии. Выберите изделие, чтобы начать расчёт.</p>
                        </div>
                    </header>
                    <div class="home-stats" aria-label="Сведения о системе">
                        <div class="home-stat"><span>Доступные калькуляторы</span><strong id="homeModuleCount">—</strong><small>Цифровая и широкоформатная печать</small></div>
                        <div class="home-stat"><span>Дата прайса</span><strong id="homePriceDate">—</strong><small>Дата публикации настроек расчёта</small></div>
                        <div class="home-stat"><span>Режим работы</span><strong id="homeAccessMode">Менеджер</strong><small>Права текущего сеанса</small></div>
                    </div>
                    <div class="home-section-heading"><h2>Новый расчёт</h2><p>Откройте калькулятор одним нажатием</p></div>
                    <div id="homeModuleCards" class="home-module-grid" aria-label="Калькуляторы"></div>
                    <div class="home-bottom-grid">
                        <section class="home-panel" aria-labelledby="homeRecentTitle">
                            <div class="home-panel-title"><h2 id="homeRecentTitle">Недавно открытые</h2><span>На этом устройстве</span></div>
                            <div id="homeRecentModules" class="home-recent-list"></div>
                        </section>
                        <section class="home-panel" aria-labelledby="homeInfoTitle">
                            <div class="home-panel-title"><h2 id="homeInfoTitle">Рабочая информация</h2></div>
                            <p class="home-info-text">Цены рассчитываются сервером по опубликованной конфигурации. Изменения в справочниках влияют на новые расчёты после публикации.</p>
                            <div id="homeAdminActions" class="home-admin-actions hidden">
                                <button type="button" data-home-view="config"><span data-icon="config"></span><span>Конфигурация</span><span data-icon="arrowUpRight" data-icon-size="16"></span></button>
                                <button type="button" data-home-view="system"><span data-icon="system"></span><span>Состояние системы</span><span data-icon="arrowUpRight" data-icon-size="16"></span></button>
                                <button type="button" data-home-view="updates"><span data-icon="updates"></span><span>Обновления</span><span data-icon="arrowUpRight" data-icon-size="16"></span></button>
                            </div>
                        </section>
                    </div>
                </div>
            </section>

            <section class="view hidden unified-calculator" id="view-sheet">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Цифровая печать · V2</div>
                        <h1>Листовая продукция</h1>
                        <p class="muted">Выберите формат, тираж, бумагу и обработку.</p>
                    </div>
                    <button id="sheetBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="sheet-layout">
                    <div class="calculator-layout sheet-main-grid">
                    <div class="calculator-form-card sheet-form-column">
                        <form id="sheetCalculatorForm" class="calculator-form">
                            <section class="form-panel sheet-input-card" aria-labelledby="sheetProductHeading">
                                <h2 id="sheetProductHeading">Изделие и тираж</h2>
                                <div><div class="sheet-field-label" id="sheetFormatLabel">Формат</div>
                                    <select id="sheetFormat" name="format" class="sheet-native-control" aria-label="Формат" required></select>
                                    <div id="sheetFormatChoices" class="sheet-choice-list" role="group" aria-labelledby="sheetFormatLabel"></div>
                                </div>
                                <div id="sheetCustomSize" class="form-grid two hidden">
                                    <label>Ширина, мм<input id="sheetWidth" name="width" type="number" min="1" step="1"></label>
                                    <label>Высота, мм<input id="sheetHeight" name="height" type="number" min="1" step="1"></label>
                                </div>
                                <div class="sheet-quantity-row">
                                    <label><span id="sheetQuantityLabel">Тираж, шт.</span><input id="sheetQuantity" name="quantity" type="number" min="1" step="1" value="100" required></label>
                                    <div id="sheetQuantityChoices" class="sheet-choice-list" role="group" aria-label="Готовые тиражи"></div>
                                </div>
                            </section>
                            <section class="form-panel sheet-input-card" aria-labelledby="sheetPrintHeading">
                                <h2 id="sheetPrintHeading">Материал и печать</h2>
                                <div class="form-grid two">
                                    <label>Цветность<select id="sheetPrintType" name="print_type" required></select></label>
                                    <label>Тип бумаги<select id="sheetPaperGroup" required></select></label>
                                </div>
                                <div class="sheet-paper-selection-row">
                                    <div class="sheet-density-field"><div class="sheet-field-label" id="sheetDensityLabel">Плотность</div><div id="sheetDensityChoices" class="sheet-choice-list" role="group" aria-labelledby="sheetDensityLabel"></div></div>
                                    <label id="sheetPaperVariant">Вариант бумаги<select id="sheetPaperType" name="paper_type" required></select></label>
                                </div>
                                <div><div class="sheet-field-label" id="sheetLaminationLabel">Тип ламинации</div>
                                    <select id="sheetLamination" class="sheet-native-control" aria-label="Тип ламинации"><option value="">Без ламинации</option></select>
                                    <div id="sheetLaminationChoices" class="sheet-choice-list" role="group" aria-labelledby="sheetLaminationLabel"></div>
                                </div>
                            </section>
                            <section class="form-panel sheet-input-card" aria-labelledby="sheetFinishingHeading">
                                <h2 id="sheetFinishingHeading">Постпечатная обработка</h2>
                                <div id="sheetServices" class="option-list"></div>
                            </section>
                            <section class="form-panel sheet-input-card" aria-labelledby="sheetExtrasHeading">
                                <h2 id="sheetExtrasHeading">Доп. услуги</h2>
                                <div id="sheetLogistics" class="option-list compact"></div>
                            </section>
                            <div class="calculator-actions"><button id="sheetCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button></div>
                        </form>
                    </div>
                    <aside class="sheet-order-sidebar" aria-labelledby="sheetOrderHeading">
                        <h2 id="sheetOrderHeading">Ваш расчёт</h2>
                        <details class="sheet-order-details" open>
                            <summary>Параметры заказа</summary>
                            <div id="sheetOrderSelection" class="sheet-order-selection"></div>
                        </details>
                        <div id="sheetSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                            <div class="sheet-summary-prices" id="sheetSummaryPrices">
                                <div class="calc-summary-info sheet-client-price">
                                    <span class="calc-summary-label">Стоимость для клиента</span>
                                    <div class="calc-summary-values"><strong id="sheetSummaryTotal">—</strong><span id="sheetSummaryUnit"></span></div>
                                    <span id="sheetRequiredQuantity" class="sheet-quantity-note"></span>
                                    <span id="sheetSummaryStatus" class="calc-summary-status" role="status" aria-live="polite">Заполните параметры заказа</span>
                                </div>
                                <div id="sheetAdminPrice" class="sheet-admin-price" hidden>
                                    <span class="calc-summary-label">Себестоимость</span>
                                    <div class="calc-summary-values"><strong id="sheetAdminTotal">—</strong><span id="sheetAdminUnit"></span></div>
                                    <span id="sheetActualQuantity" class="sheet-quantity-note"></span>
                                </div>
                            </div>
                            <div id="sheetCopyActions" class="sheet-copy-actions" role="group" aria-label="Копирование расчёта"></div>
                            <button class="btn secondary" type="button" id="sheetSummaryCalculate" hidden>Повторить расчёт</button>
                        </div>

                    </aside>
                    </div>
                    <details id="sheetFullDetails" class="sheet-full-details" hidden>
                        <div id="sheetResult" class="calculator-result" tabindex="-1"></div>
                    </details>
                </div>

            </section>

            <section class="view hidden unified-calculator" id="view-notepad">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Цифровая печать · V2</div>
                        <h1>Блокноты</h1>
                        <p class="muted">Выберите обложку, блок и тип пружины.</p>
                    </div>
                    <button id="notepadBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="notepadCalculatorForm" class="calculator-form">
                            <section class="form-panel">
                                <h2 class="form-section-title">Брошюровка</h2>
                                <div class="form-grid two">
                                    <label>Формат
                                        <select id="notepadFormat" required></select>
                                    </label>
                                    <label>Тираж, шт.
                                        <input id="notepadQuantity" type="number" min="1" max="1000" step="1" value="1" required>
                                    </label>
                                </div>
                                <div id="notepadCustomSize" class="form-grid two hidden">
                                    <label>Ширина, мм
                                        <input id="notepadWidth" type="number" min="10" max="310" step="1">
                                    </label>
                                    <label>Высота, мм
                                        <input id="notepadHeight" type="number" min="10" max="440" step="1">
                                    </label>
                                </div>
                                <div class="form-grid two">
                                    <label>Ориентация брошюровки
                                        <select id="notepadOrientation" required></select>
                                    </label>
                                    <label>Тип пружины
                                        <select id="notepadBinding" required></select>
                                    </label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Обложка и подложка</h2>
                                <div class="form-grid two">
                                    <label>Бумага
                                        <select id="notepadCoverPaper" required></select>
                                    </label>
                                    <label>Печать
                                        <select id="notepadCoverPrint" required></select>
                                    </label>
                                <label>Ламинация обложки
                                    <select id="notepadCoverLamination"><option value="">Без ламинации</option></select>
                                </label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Блок</h2>
                                <div class="form-grid two">
                                    <label>Бумага блока
                                        <select id="notepadBlockPaper" required></select>
                                    </label>
                                    <label>Печать блока
                                        <select id="notepadBlockPrint" required></select>
                                    </label>
                                <label>Количество листов в блокноте
                                    <input id="notepadPages" type="number" min="10" max="200" step="1" value="50" required>
                                    <span class="hint">Сохраняется логика текущего калькулятора: указанное количество полностью участвует в расчёте блока.</span>
                                </label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Постпечатная обработка</h2>
                                <div id="notepadServices" class="option-list"></div>

                                <div id="notepadSheetInfo" class="notice info">Выберите параметры, чтобы увидеть расчёт листов SRA3.</div>

                            </section>
                            <div class="calculator-actions">
                                <button id="notepadCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button>
                            </div>
                        </form>
                    </div>
                    <div id="notepadResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="notepadSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="notepadSummaryTotal">—</strong>
                            <span id="notepadSummaryUnit"></span>
                        </div>
                        <span id="notepadSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#notepadResult" id="notepadSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="notepadSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="notepadSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden unified-calculator" id="view-brochure">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Цифровая печать · V2</div>
                        <h1>Брошюры</h1>
                        <p class="muted">Укажите тираж, общее число полос и способ сборки.</p>
                    </div>
                    <button id="brochureBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="brochureCalculatorForm" class="calculator-form">
                            <section class="form-panel">
                                <h2 class="form-section-title">Основные параметры</h2>
                                <div class="form-grid two">
                                    <label>Формат в закрытом виде
                                        <select id="brochureFormat" required></select>
                                    </label>
                                    <label>Тираж, шт.
                                        <input id="brochureQuantity" type="number" min="1" max="10000" step="1" value="1" required>
                                    </label>
                                </div>
                                <div id="brochureCustomSize" class="form-grid two hidden">
                                    <label>Ширина, мм<input id="brochureWidth" type="number" min="10" max="1000" step="1"></label>
                                    <label>Высота, мм<input id="brochureHeight" type="number" min="10" max="1000" step="1"></label>
                                </div>
                                <div class="form-grid two">
                                    <label>Сторона брошюровки<select id="brochureBindingSide" required></select></label>
                                    <label>Скрепление<select id="brochureBinding" required></select></label>
                                </div>
                                <label>Всего полос (страниц)
                                    <input id="brochureTotalPages" type="number" min="1" max="1000" step="4" value="12" required>
                                    <span id="brochurePagesHint" class="hint">Для скобы общее количество полос должно быть кратно 4. Если включена отдельная обложка и подложка, её 4 полосы входят в общее количество.</span>
                                </label>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Печать блока</h2>
                                <div class="form-grid two">
                                    <label>Бумага блока<select id="brochureBlockPaper" required></select></label>
                                    <label>Красочность блока<select id="brochureBlockPrint" required></select></label>
                                <label>Ламинация блока<select id="brochureBlockLamination"><option value="">Без ламинации</option></select></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Обложка и подложка</h2>
                                <label class="check-label calendar-toggle"><input id="brochureHasCover" type="checkbox"><span>Отдельная обложка и подложка</span></label>
                                <div id="brochureCoverSettings" class="calendar-inner-panel hidden">
                                    <div class="form-grid two">
                                        <label>Бумага обложки/подложки<select id="brochureCoverPaper"></select></label>
                                        <label>Красочность<select id="brochureCoverPrint"></select></label>
                                    <label>Ламинация обложки<select id="brochureCoverLamination"><option value="">Без ламинации</option></select></label>
                                    </div>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Постпечатная обработка</h2>
                                <div id="brochureServices" class="option-list"></div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Сборка и доп. услуги</h2>
                                <label id="brochureAssemblyAdminRow" class="check-label calendar-toggle admin-only hidden"><input id="brochureAssemblyEnabled" type="checkbox" checked><span>Сборка +15%</span></label>
                                <div id="brochureAssemblyManagerNote" class="notice info">Для скобы и пружины сборка +15% включена.</div>
                                <div id="brochureLogistics" class="option-list compact"></div>

                                <div id="brochureLayoutInfo" class="notice info">Выберите параметры, чтобы увидеть раскладку и количество листов SRA3.</div>

                            </section>
                            <div class="calculator-actions">
                                <button id="brochureCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button>
                            </div>
                        </form>
                    </div>
                    <div id="brochureResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="brochureSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="brochureSummaryTotal">—</strong>
                            <span id="brochureSummaryUnit"></span>
                        </div>
                        <span id="brochureSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#brochureResult" id="brochureSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="brochureSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="brochureSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden" id="view-calendar">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Цифровая печать · V2</div>
                        <h1>Календари</h1>
                        <p class="muted">Выберите тип календаря, материалы и комплектующие.</p>
                    </div>
                    <button id="calendarBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout calendar-layout">
                    <div class="calculator-form-card">
                        <form id="calendarCalculatorForm" class="calculator-form">
                            <section class="form-panel">
                                <h2 class="form-section-title">Календарь</h2>
                                <div class="form-grid two calendar-order-fields">
                                    <label>Тип календаря
                                        <select id="calendarProductType" required></select>
                                        <span id="calendarProductHint" class="hint"></span>
                                    </label>
                                    <label>Тираж, шт.
                                        <input id="calendarQuantity" type="number" min="1" max="100000" step="1" value="50" required>
                                    </label>
                                </div>

                            </section>
                            <div id="calendarQuarterlySection" class="calendar-product-section">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Шапка</h2>
                                    <div class="form-grid calendar-header-fields">
                                        <label>Бумага<select id="calendarQuarterlyHeaderPaper"></select></label>
                                        <label>Печать<select id="calendarQuarterlyHeaderPrint"></select></label>
                                        <label>Ламинация<select id="calendarQuarterlyHeaderLamination"></select></label>
                                    </div>

                                </section>
                                <section class="form-panel">
                                    <h2 class="form-section-title">Подложки / рекламные поля</h2>
                                    <div id="calendarQuarterlyPanels" class="calendar-stack"></div>

                                </section>
                                <section class="form-panel">
                                    <h2 class="form-section-title">Календарные блоки</h2>
                                    <div class="calendar-block-grid">
                                    <div class="form-grid two">
                                        <label>Тип блоков
                                            <select id="calendarQuarterlyBlockType">
                                                <option value="standard">Готовые стандартные</option>
                                                <option value="individual">Индивидуальная печать</option>
                                            </select>
                                        </label>
                                        <label>Подвес
                                            <select id="calendarQuarterlyHanger">
                                                <option value="none">Без подвеса</option>
                                                <option value="eyelet">Люверс</option>
                                                <option value="rigel">Ригель</option>
                                            </select>
                                        </label>
                                    </div>
                                    <div id="calendarQuarterlyStandardBlock" class="calendar-inner-panel">
                                        <div class="form-grid two">
                                            <label>Остаток блоков, комплектов<input id="calendarQuarterlyBlockStock" type="number" min="0" step="1" value="0"></label>
                                            <label>Расчёт готовых блоков
                                                <select id="calendarQuarterlyBlockPricingMode">
                                                    <option value="usage">Б — по фактическому расходу</option>
                                                    <option value="purchase">А — по фактической закупке</option>
                                                </select>
                                            </label>
                                        </div>
                                        <div id="calendarQuarterlyStockHint" class="hint"></div>
                                    </div>
                                    <div id="calendarQuarterlyIndividualBlock" class="calendar-inner-panel hidden">
                                        <div class="form-grid two">
                                            <label>Бумага блока<select id="calendarQuarterlyBlockPaper"></select></label>
                                            <label>Фон блока
                                                <select id="calendarQuarterlyBlockBackground">
                                                    <option value="white">Белый — 3 страницы на SRA3</option>
                                                    <option value="filled">С заливкой — 2 страницы на SRA3</option>
                                                </select>
                                            </label>
                                        </div>
                                    </div>
                                    </div>
                                    <div class="notice info calendar-spec-note">Курсор — 1 шт. на календарь. Пружины — 3 шт. на календарь.</div>
                            </section>
                            </div>

                            <div id="calendarMini3Section" class="calendar-product-section hidden">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Шапка</h2>
                                    <div class="form-grid calendar-header-fields">
                                        <label>Бумага<select id="calendarMini3HeaderPaper"></select></label>
                                        <label>Печать<select id="calendarMini3HeaderPrint"></select></label>
                                        <label>Ламинация<select id="calendarMini3HeaderLamination"></select></label>
                                    </div>

                                </section>
                                <section class="form-panel">
                                    <h2 class="form-section-title">Подложка</h2>
                                    <div class="form-grid two">
                                        <label>Тип подложки
                                            <select id="calendarMini3BackingMode">
                                                <option value="ad">С рекламой</option>
                                                <option value="blank">Пустая, без печати</option>
                                            </select>
                                        </label>
                                        <label>Бумага<select id="calendarMini3BackingPaper"></select></label>
                                    </div>
                                    <div id="calendarMini3BackingPrintSettings" class="form-grid two">
                                        <label>Печать<select id="calendarMini3BackingPrint"></select></label>
                                        <label>Ламинация<select id="calendarMini3BackingLamination"></select></label>
                                    </div>
                                    <div id="calendarMini3BackingHint" class="hint"></div>

                                </section>
                                <section class="form-panel">
                                    <h2 class="form-section-title">Календарный блок</h2>
                                    <div class="calendar-block-grid">
                                    <label>Тип блока
                                        <select id="calendarMini3BlockType">
                                            <option value="standard">Готовый блок</option>
                                            <option value="individual">Индивидуальная печать</option>
                                        </select>
                                    </label>
                                    <div id="calendarMini3StandardBlock" class="calendar-inner-panel">
                                        <div class="form-grid two">
                                            <label>Остаток блоков, комплектов<input id="calendarMini3BlockStock" type="number" min="0" step="1" value="0"></label>
                                            <label>Расчёт готовых блоков
                                                <select id="calendarMini3BlockPricingMode">
                                                    <option value="usage">Б — по фактическому расходу</option>
                                                    <option value="purchase">А — по фактической закупке</option>
                                                </select>
                                            </label>
                                        </div>
                                        <div id="calendarMini3StockHint" class="hint"></div>
                                    </div>
                                    <div id="calendarMini3IndividualBlock" class="calendar-inner-panel hidden">
                                        <label>Бумага блока<select id="calendarMini3BlockPaper"></select></label>
                                        <div id="calendarMini3BlockHint" class="hint"></div>
                                    </div>
                                    </div>
                                    <label class="check-label calendar-toggle"><input id="calendarMini3Cursor" type="checkbox"><span>Добавить курсор</span></label>
                                    <div class="notice info calendar-spec-note">Пружина — 1 шт. на календарь. Люверс — 1 шт. на календарь.</div>
                            </section>
                            </div>

                            <div id="calendarFlipSection" class="calendar-product-section hidden">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Блок А3</h2>
                                    <label>Бумага блока<select id="calendarFlipBlockPaper"></select></label>
                                    <div id="calendarFlipBlockHint" class="hint">12 листов А3 на календарь, печать 4+0.</div>

                                </section>
                                <section class="form-panel">
                                    <h2 class="form-section-title">Обложка</h2>
                                    <label class="check-label calendar-toggle"><input id="calendarFlipHasCover" type="checkbox"><span>Добавить обложку</span></label>
                                    <div id="calendarFlipCoverSettings" class="calendar-inner-panel hidden">
                                        <div class="form-grid two">
                                            <label>Бумага обложки<select id="calendarFlipCoverPaper"></select></label>
                                            <label>Ламинация<select id="calendarFlipCoverLamination"></select></label>
                                        </div>
                                    </div>
                                    <div class="notice info calendar-spec-note">Печать — 4+0. Пружина А3 — 1 шт. Ригель — 1 шт. на календарь.</div>
                            </section>
                            </div>

                            <section class="form-panel">
                                <h2 class="form-section-title">Сборка и доп. услуги</h2>
                                <label id="calendarAssemblyAdminRow" class="check-label calendar-toggle admin-only hidden"><input id="calendarAssemblyEnabled" type="checkbox" checked><span>Сборка включена</span></label>
                                <div id="calendarAssemblyManagerNote" class="notice info">Сборка включена.</div>
                                <div id="calendarLogistics" class="option-list compact"></div>

                            </section>
                            <div class="calculator-actions">
                                <button id="calendarCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button>
                            </div>
                        </form>
                    </div>
                    <div id="calendarResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="calendarSummaryBar" class="calendar-summary-bar" aria-label="Итог расчёта календаря" hidden>
                    <div class="calendar-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calendar-summary-label">Стоимость заказа</span>
                        <div class="calendar-summary-values">
                            <strong id="calendarSummaryTotal">—</strong>
                            <span id="calendarSummaryUnit"></span>
                        </div>
                        <span id="calendarSummaryStatus" class="calendar-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calendar-summary-actions">
                        <a class="btn secondary" href="#calendarResult" id="calendarSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="calendarSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="calendarSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>


            <section class="view hidden unified-calculator" id="view-film">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Широкоформатная печать · V2</div>
                        <h1>Печать на плёнке</h1>
                        <p class="muted">Укажите материал, размер и качество печати.</p>
                    </div>
                    <button id="filmBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="filmCalculatorForm" class="calculator-form">
                            <div id="filmAdminSupplierControls" class="admin-only hidden">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Подбор поставщика</h2>
                                    <div class="form-grid two">
                                        <label>Режим подбора
                                            <select id="filmSupplierMode"></select>
                                        </label>
                                        <label id="filmSupplierRow" class="hidden">Поставщик
                                            <select id="filmSupplier"></select>
                                        </label>
                                    </div>
                            </section>
                            </div>

                            <section class="form-panel">
                                <h2 class="form-section-title">Материал и печать</h2>
                                <div class="form-grid two">
                                    <label>Материал
                                        <select id="filmMaterial" required></select>
                                    </label>
                                    <label>Качество печати
                                        <select id="filmQuality" required></select>
                                    </label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Размер и тираж</h2>
                                <div class="form-grid two">
                                    <label>Ширина, мм
                                        <input id="filmWidth" type="number" min="1" step="1" required>
                                    </label>
                                    <label>Высота, мм
                                        <input id="filmHeight" type="number" min="1" step="1" required>
                                    </label>
                                <label>Количество, шт.
                                    <input id="filmQuantity" type="number" min="1" step="1" required>
                                </label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Постобработка</h2>
                                <div class="option-list compact">
                                    <label id="filmRezkaRow" class="check-label option-row simple"><input id="filmRezka" type="checkbox"><span>Резка в размер</span></label>
                                </div>
                                <label>Ламинация
                                    <select id="filmLamination"><option value="">Без ламинации</option></select>
                                </label>
                                <div id="filmLakRow" class="option-list compact hidden">
                                    <label class="check-label option-row simple"><input id="filmLakFolga" type="checkbox"><span>Лак / фольга</span></label>
                                    <div class="hint">Доступно для белой плёнки при УФ-печати.</div>
                                </div>

                            </section>
                            <div class="calculator-actions">
                                <button id="filmCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button>
                            </div>
                        </form>
                    </div>
                    <div id="filmResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="filmSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="filmSummaryTotal">—</strong>
                            <span id="filmSummaryUnit"></span>
                        </div>
                        <span id="filmSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#filmResult" id="filmSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="filmSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="filmSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden unified-calculator" id="view-banner">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Широкоформатная печать · V2</div>
                        <h1>Баннеры</h1>
                        <p class="muted">Выберите полотно, размер и обработку краёв.</p>
                    </div>
                    <button id="bannerBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="bannerCalculatorForm" class="calculator-form">
                            <div id="bannerAdminSupplierControls" class="admin-only hidden">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Подбор поставщика</h2>
                                    <div class="form-grid two">
                                        <label>Режим подбора<select id="bannerSupplierMode"></select></label>
                                        <label id="bannerSupplierRow" class="hidden">Поставщик<select id="bannerSupplier"></select></label>
                                    </div>
                            </section>
                            </div>

                            <section class="form-panel">
                                <h2 class="form-section-title">Материал и печать</h2>
                                <div class="form-grid two">
                                    <label>Материал<select id="bannerMaterial" required></select></label>
                                    <label>Качество печати<select id="bannerQuality" required></select></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Размер и тираж</h2>
                                <div class="form-grid two">
                                    <label>Ширина, мм<input id="bannerWidth" type="number" min="1" step="1" required></label>
                                    <label>Высота, мм<input id="bannerHeight" type="number" min="1" step="1" required></label>
                                <label>Количество, шт.<input id="bannerQuantity" type="number" min="1" step="1" required></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Постобработка</h2>
                                <div class="option-list compact">
                                    <label id="bannerRezkaRow" class="check-label option-row simple"><input id="bannerRezka" type="checkbox"><span>Резка в размер</span></label>
                                    <label id="bannerSkleykaRow" class="check-label option-row simple"><input id="bannerSkleyka" type="checkbox"><span>Склейка по изображению</span></label>
                                </div>

                                <div class="calc-postpress-grid">
                                <div id="bannerProkleykaRow" class="calendar-inner-panel">
                                    <div class="toolbar wrap" style="justify-content:space-between">
                                        <strong>Проклейка края</strong>
                                        <button id="bannerProkleykaPerimeter" class="btn small secondary" type="button">Периметр</button>
                                    </div>
                                    <div class="form-grid two">
                                        <label class="check-label"><input class="banner-prokleyka-side" type="checkbox" value="top"><span>Верх</span></label>
                                        <label class="check-label"><input class="banner-prokleyka-side" type="checkbox" value="right"><span>Право</span></label>
                                        <label class="check-label"><input class="banner-prokleyka-side" type="checkbox" value="bottom"><span>Низ</span></label>
                                        <label class="check-label"><input class="banner-prokleyka-side" type="checkbox" value="left"><span>Лево</span></label>
                                    </div>
                                </div>

                                <div id="bannerLuversRow" class="calendar-inner-panel">
                                    <label class="check-label"><input id="bannerLuvers" type="checkbox"><span><strong>Люверсы</strong></span></label>
                                    <div id="bannerLuversControls" class="hidden">
                                        <label>Способ расчёта
                                            <select id="bannerLuversMode">
                                                <option value="default_step">Стандартный шаг</option>
                                                <option value="custom_step">Свой шаг</option>
                                                <option value="manual_count">Ручное количество</option>
                                            </select>
                                        </label>
                                        <label id="bannerLuversStepRow" class="hidden">Шаг, мм<input id="bannerLuversStep" type="number" min="50" step="10" value="300"></label>
                                        <label id="bannerLuversManualRow" class="hidden">Количество на изделие, шт.<input id="bannerLuversManual" type="number" min="0" step="1" value="0"></label>
                                    </div>
                                </div>

                                </div>

                            </section>
                            <div class="calculator-actions"><button id="bannerCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button></div>
                        </form>
                    </div>
                    <div id="bannerResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="bannerSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="bannerSummaryTotal">—</strong>
                            <span id="bannerSummaryUnit"></span>
                        </div>
                        <span id="bannerSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#bannerResult" id="bannerSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="bannerSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="bannerSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden unified-calculator" id="view-other">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Широкоформатная печать · V2</div>
                        <h1>Прочее</h1>
                        <p class="muted">Постерная бумага, холст, бэклит и другие материалы.</p>
                    </div>
                    <button id="otherBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="otherCalculatorForm" class="calculator-form">
                            <div id="otherAdminSupplierControls" class="admin-only hidden">
                                <section class="form-panel">
                                    <h2 class="form-section-title">Подбор поставщика</h2>
                                    <div class="form-grid two">
                                        <label>Режим подбора<select id="otherSupplierMode"></select></label>
                                        <label id="otherSupplierRow" class="hidden">Поставщик<select id="otherSupplier"></select></label>
                                    </div>
                            </section>
                            </div>

                            <section class="form-panel">
                                <h2 class="form-section-title">Материал и печать</h2>
                                <div class="form-grid two">
                                    <label>Материал<select id="otherMaterial" required></select></label>
                                    <label>Качество печати<select id="otherQuality" required></select></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Размер и тираж</h2>
                                <div class="form-grid two">
                                    <label>Ширина, мм<input id="otherWidth" type="number" min="1" step="1" required></label>
                                    <label>Высота, мм<input id="otherHeight" type="number" min="1" step="1" required></label>
                                <label>Количество, шт.<input id="otherQuantity" type="number" min="1" step="1" required></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Постобработка</h2>
                                <div class="option-list compact">
                                    <label id="otherRezkaRow" class="check-label option-row simple"><input id="otherRezka" type="checkbox"><span>Резка в размер</span></label>
                                </div>

                            </section>
                            <div class="calculator-actions"><button id="otherCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button></div>
                        </form>
                    </div>
                    <div id="otherResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="otherSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="otherSummaryTotal">—</strong>
                            <span id="otherSummaryUnit"></span>
                        </div>
                        <span id="otherSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#otherResult" id="otherSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="otherSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="otherSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden unified-calculator" id="view-stickers">
                <div class="page-head">
                    <div>
                        <div class="eyebrow">Широкоформатная печать · V2</div>
                        <h1>Печать стикеров</h1>
                        <p class="muted">Расчёт по площади или количеству. Минимальный заказ — 0,5 м².</p>
                    </div>
                    <button id="stickersBackBtn" class="btn secondary" type="button">← Все модули</button>
                </div>

                <div class="calculator-layout">
                    <div class="calculator-form-card">
                        <form id="stickersCalculatorForm" class="calculator-form">
                            <section class="form-panel">
                                <h2 class="form-section-title">Материал и печать</h2>
                                <div class="form-grid two">
                                    <label>Материал<select id="stickersMaterial" required></select></label>
                                    <label>Качество печати<select id="stickersQuality" required></select></label>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Дополнительные условия</h2>
                                <div class="option-list compact">
                                    <label id="stickersLaminationRow" class="check-label option-row simple hidden"><input id="stickersExtraLamination" type="checkbox"><span>Доп. ламинация</span></label>
                                    <div id="stickersLaminationHint" class="hint hidden">Доступно только для белой плёнки на экосольвенте.</div>
                                    <label id="stickersLakRow" class="check-label option-row simple hidden"><input id="stickersLakFolga" type="checkbox"><span>Лак / фольга</span></label>
                                    <div id="stickersLakHint" class="hint hidden">Доступно только для белой/прозрачной плёнки на УФ-печати.</div>
                                    <div id="stickersSmallHint" class="notice info hidden"></div>
                                </div>

                            </section>
                            <section class="form-panel">
                                <h2 class="form-section-title">Площадь и размер стикера</h2>
                                <label>Режим расчёта
                                    <select id="stickersMode">
                                        <option value="area">По площади</option>
                                        <option value="quantity">По количеству</option>
                                    </select>
                                </label>
                                <div class="form-grid two">
                                    <label id="stickersAreaRow">Площадь печати, м²<input id="stickersArea" type="number" min="0.5" step="0.1" required></label>
                                    <label id="stickersQuantityRow" class="hidden">Нужно стикеров, шт.<input id="stickersRequiredQuantity" type="number" min="1" step="1"></label>
                                    <label>Ширина стикера, мм<input id="stickersWidth" type="number" min="1" step="0.1" required></label>
                                    <label>Высота стикера, мм<input id="stickersHeight" type="number" min="1" step="0.1" required></label>
                                </div>
                                <div class="hint">Площадь округляется вверх кратно 0,1 м². Между стикерами и от края полотна — 2,5 мм.</div>

                                <div id="stickersLayoutPreview" class="calendar-inner-panel sticker-layout-preview"></div>

                            </section>
                            <div class="calculator-actions"><button id="stickersCalculateBtn" class="btn primary wide" type="submit">Рассчитать стоимость</button></div>
                        </form>
                    </div>
                    <div id="stickersResult" class="calculator-result" tabindex="-1"></div>
                </div>
                <aside id="stickersSummaryBar" class="calc-summary-bar" aria-label="Итог расчёта" hidden>
                    <div class="calc-summary-info" aria-live="polite" aria-atomic="true">
                        <span class="calc-summary-label">Стоимость заказа</span>
                        <div class="calc-summary-values">
                            <strong id="stickersSummaryTotal">—</strong>
                            <span id="stickersSummaryUnit"></span>
                        </div>
                        <span id="stickersSummaryStatus" class="calc-summary-status">Заполните параметры и рассчитайте стоимость</span>
                    </div>
                    <div class="calc-summary-actions">
                        <a class="btn secondary" href="#stickersResult" id="stickersSummaryDetails" hidden>К детализации</a>
                        <button class="btn secondary" type="button" id="stickersSummaryCopy" disabled>Скопировать для клиента</button>
                        <button class="btn primary" type="button" id="stickersSummaryCalculate">Рассчитать стоимость</button>
                    </div>
                </aside>
            </section>

            <section class="view hidden admin-view" id="view-history" aria-labelledby="historyTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="historyTitle">История расчётов</h1>
                        <p>Сюда попадает каждый расчёт, текст которого скопировали для клиента. Номер расчёта можно добавить в сам текст — поле «Номер расчёта» в шаблонах копирования.</p>
                    </div>
                </header>
                <section class="admin-card">
                    <form class="admin-card-head history-filters" id="historyFilters" role="search">
                        <label class="history-search"><span class="config-visually-hidden">Поиск по истории</span><input id="historySearch" type="search" placeholder="Номер, формат, бумага, текст расчёта"></label>
                        <label class="history-module"><span class="config-visually-hidden">Калькулятор</span><select id="historyModule"><option value="">Все калькуляторы</option></select></label>
                    </form>
                    <div id="historyTable"><div class="admin-empty">Загрузка…</div></div>
                    <div class="history-pager" id="historyPager" hidden>
                        <span id="historyPagerText"></span>
                        <div class="admin-row-actions"><button class="btn secondary small" type="button" id="historyPrev">Назад</button><button class="btn secondary small" type="button" id="historyNext">Дальше</button></div>
                    </div>
                </section>
                <dialog id="historyDialog" class="admin-dialog" aria-labelledby="historyDialogTitle">
                    <div class="admin-dialog-head">
                        <div><h2 id="historyDialogTitle">Расчёт</h2><p id="historyDialogMeta"></p></div>
                        <button type="button" class="btn secondary small" id="historyDialogClose">Закрыть</button>
                    </div>
                    <dl class="admin-facts" id="historyDialogFacts"></dl>
                    <div class="history-compare" id="historyCompare" hidden></div>
                    <pre class="history-text" id="historyDialogText"></pre>
                    <div class="admin-dialog-actions">
                        <button type="button" class="btn secondary is-danger-text admin-only hidden" id="historyDelete">Удалить из истории</button>
                        <span class="admin-dialog-spacer"></span>
                        <button type="button" class="btn secondary" id="historyRecalc">Сравнить с текущим прайсом</button>
                        <button type="button" class="btn primary" id="historyCopy" autofocus>Скопировать текст</button>
                    </div>
                </dialog>
            </section>

            <section class="view hidden admin-view" id="view-config" aria-labelledby="configPageTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="configPageTitle">Конфигурация</h1>
                        <p id="configVersionSummary" class="admin-head-meta"></p>
                    </div>
                    <div class="admin-head-actions">
                        <button class="btn secondary" id="importConfigBtn" type="button" title="Загрузить цены и настройки из файла экспорта">Импорт</button>
                        <input id="importConfigFile" type="file" accept=".json,application/json" hidden>
                        <a class="btn secondary" href="api.php?action=config.export" download title="Скачать опубликованные цены и настройки для установки на другом компьютере">Экспорт</a>
                        <dialog id="configImportDialog" aria-labelledby="configImportTitle">
                            <h3 id="configImportTitle">Импорт конфигурации</h3>
                            <p>Будут заменены цены и настройки из выбранного файла.</p>
                            <ul id="configImportSummary"></ul>
                            <p>Пароли, доступ и оформление сайта сохранятся. Текущая редакция останется в разделе «Версии» для отката.</p>
                            <p id="configImportError" role="alert"></p>
                            <div class="import-actions"><button type="button" class="btn secondary" id="cancelConfigImport">Отмена</button><button type="button" class="btn primary" id="applyConfigImport">Применить</button></div>
                        </dialog>
                    </div>
                </header>

                <div class="config-shell">
                    <nav class="config-sidebar" aria-label="Разделы конфигурации">
                        <div class="config-nav-group is-open" data-nav-group="digital">
                            <button class="config-nav-group-btn active" type="button" data-config-scope="digital">Цифровая печать</button>
                            <div class="config-subnav" data-scope-nav="digital"></div>
                        </div>
                        <div class="config-nav-group" data-nav-group="wideformat">
                            <button class="config-nav-group-btn" type="button" data-config-scope="wideformat">Широкоформатная печать</button>
                            <div class="config-subnav" data-scope-nav="wideformat" hidden></div>
                        </div>
                        <div class="config-nav-group" data-nav-group="copy_templates">
                            <button class="config-nav-group-btn" type="button" data-config-scope="copy_templates">Шаблоны копирования</button>
                            <div class="config-subnav" data-scope-nav="copy_templates" hidden></div>
                        </div>
                    </nav>

                    <div class="config-main-column">
                        <div class="config-workspace-card">
                            <div class="config-workspace-head">
                                <h2 id="configCurrentSection">Бумага</h2>
                                <label class="config-compact-search">
                                    <span class="config-visually-hidden">Поиск по разделу</span>
                                    <input id="configSearch" type="search" placeholder="Найти в разделе">
                                </label>
                            </div>

                            <select id="configEditorVersion" class="hidden" aria-hidden="true"></select>
                            <select id="configScope" class="hidden" aria-hidden="true"></select>
                            <button id="loadConfigBtn" class="hidden" type="button">Открыть</button>

                            <div id="configStructuredEditor" class="config-structured-editor">
                                <div class="admin-empty">Загрузка конфигурации…</div>
                            </div>

                            <div id="configConflict" class="admin-alert is-error" hidden>
                                <strong>Раздел изменили в другой вкладке. Ваши правки остались на экране.</strong>
                                <pre></pre>
                                <button type="button" class="btn secondary" id="reloadConflict">Загрузить сохранённый раздел</button>
                            </div>
                            <div class="config-sticky-actions">
                                <div class="config-save-state">
                                    <div id="configEditorStatus" class="config-editor-status" role="status">Изменений нет</div>
                                    <div class="config-save-hint" id="configSaveHint">Сохранение создаёт редакцию прайса. Предыдущие редакции доступны в разделе «Версии».</div>
                                </div>
                                <div class="config-action-buttons">
                                    <button id="refreshConfigDiffBtn" class="btn secondary" type="button">Просмотреть изменения</button>
                                    <button id="publishConfigBtn" class="btn secondary" type="button">Опубликовать</button>
                                    <button id="saveConfigBtn" class="btn primary">Сохранить</button>
                                </div>
                            </div>

                            <details class="technical-json-panel">
                                <summary>Технический JSON для разработчика</summary>
                                <p class="hint">Только для параметров, которых нет в формах выше. Ошибка в структуре может сломать расчёты.</p>
                                <textarea id="configEditor" class="code-editor" spellcheck="false"></textarea>
                                <div id="configEditorMeta" class="hint"></div>
                            </details>
                        </div>

                        <div id="configDiffCard" class="admin-card config-diff-card hidden">
                            <div class="admin-card-head">
                                <div><h2>Изменения черновика</h2><p>Сравнение с опубликованной конфигурацией.</p></div>
                                <button id="closeConfigDiffBtn" class="btn secondary small" type="button">Закрыть</button>
                            </div>
                            <div id="configDiffPanel" class="admin-card-body"></div>
                        </div>
                    </div>
                </div>
            </section>

            <section class="view hidden admin-view" id="view-versions" aria-labelledby="versionsTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="versionsTitle">Версии прайса</h1>
                        <p>Каждое сохранение создаёт новую редакцию. Опубликованные редакции не меняются: откат создаёт новую редакцию — копию выбранной.</p>
                    </div>
                </header>
                <section class="admin-card">
                    <div id="versionsTable"><div class="admin-empty">Загрузка…</div></div>
                </section>
            </section>

            <section class="view hidden admin-view" id="view-backups" aria-labelledby="backupsTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="backupsTitle">Резервные копии</h1>
                        <p>Копия включает файлы приложения и базу данных. Перед любым восстановлением система сама сохраняет копию текущего состояния.</p>
                    </div>
                    <div class="admin-head-actions">
                        <button id="createBackupBtn" class="btn primary" type="button">Создать резервную копию</button>
                    </div>
                </header>
                <section class="admin-card" aria-labelledby="backupsListTitle">
                    <div class="admin-card-head"><div><h2 id="backupsListTitle">Сохранённые копии</h2><p>Хранятся на сервере в папке <code>storage/backups</code>.</p></div></div>
                    <div id="backupsTable"><div class="admin-empty">Загрузка…</div></div>
                </section>
                <section class="admin-card" aria-labelledby="backupRestoreTitle">
                    <div class="admin-card-head"><div><h2 id="backupRestoreTitle">Восстановить из файла</h2><p>Загрузите ZIP-архив, ранее скачанный из этого раздела. Текущие данные будут заменены.</p></div></div>
                    <div class="admin-card-body">
                        <form id="backupRestoreUploadForm" class="admin-file-form">
                            <label class="admin-file">
                                <input id="backupRestoreArchive" type="file" name="backup" accept=".zip,application/zip" required>
                                <span class="admin-file-button">Выбрать файл</span>
                                <span class="admin-file-name" data-empty="ZIP-архив резервной копии">ZIP-архив резервной копии</span>
                            </label>
                            <button class="btn danger" type="submit">Восстановить</button>
                        </form>
                        <p class="hint">Подходят полные копии «Файлы и база» и старые копии «Только база». Файл <code>app/config/local.php</code> и папка <code>storage/</code> при восстановлении не перезаписываются.</p>
                    </div>
                </section>
            </section>

            <section class="view hidden admin-view" id="view-updates" aria-labelledby="updatesTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="updatesTitle">Обновление</h1>
                        <p>Перед установкой пакета система создаёт полную резервную копию файлов и базы данных.</p>
                    </div>
                </header>
                <section class="admin-card" aria-labelledby="updateInstallTitle">
                    <div class="admin-card-head"><div><h2 id="updateInstallTitle">Установить пакет</h2><p>Накопительный ZIP-пакет можно ставить поверх нескольких пропущенных версий, если текущая версия входит в его диапазон.</p></div></div>
                    <div class="admin-card-body">
                        <dl class="admin-facts">
                            <div><dt>Установленная версия</dt><dd><?= htmlspecialchars((string)($version['version'] ?? '—'), ENT_QUOTES, 'UTF-8') ?></dd></div>
                            <div><dt>Схема базы данных</dt><dd><?= htmlspecialchars((string)($version['schema_version'] ?? '—'), ENT_QUOTES, 'UTF-8') ?></dd></div>
                            <div><dt>Дата сборки</dt><dd><?= htmlspecialchars((string)($version['released_at'] ?? '—'), ENT_QUOTES, 'UTF-8') ?></dd></div>
                        </dl>
                        <form id="updateForm" class="admin-file-form update-package-form">
                            <label class="admin-file">
                                <input id="updatePackage" type="file" name="package" accept=".zip,application/zip" required>
                                <span class="admin-file-button">Выбрать файл</span>
                                <span class="admin-file-name" data-empty="ZIP-пакет обновления">ZIP-пакет обновления</span>
                            </label>
                            <button class="btn primary" type="submit">Проверить и установить</button>
                        </form>
                        <p class="hint">Полный архив для чистой установки сюда не подходит. Файлы подключения к базе и папка <code>storage/</code> при обновлении не заменяются. Формат пакета описан в <code>docs/UPDATE_PACKAGE.md</code>.</p>
                    </div>
                </section>
            </section>

            <section class="view hidden admin-view" id="view-system" aria-labelledby="systemTitle">
                <header class="admin-head">
                    <div class="admin-head-text">
                        <h1 id="systemTitle">Система</h1>
                        <p>Состояние сервера и хранилища, доступ к калькулятору, оформление и журнал событий.</p>
                    </div>
                </header>
                <nav class="settings-nav admin-tabs" aria-label="Разделы системы">
                    <button type="button" data-system-tab="overview" aria-pressed="true">Обзор</button>
                    <button type="button" data-system-tab="checks" aria-pressed="false">Диагностика</button>
                    <button type="button" data-system-tab="access" aria-pressed="false">Доступ</button>
                    <button type="button" data-system-tab="branding" aria-pressed="false">Оформление</button>
                    <button type="button" data-system-tab="events" aria-pressed="false">Журнал</button>
                </nav>

                <div class="system-tab" data-system-panel="overview">
                    <div id="systemRecommendations"></div>
                    <div class="admin-grid">
                        <section class="admin-card"><div class="admin-card-head"><h2>Версии и прайс</h2></div><div id="systemVersionDetails" class="admin-card-body system-detail-list"></div></section>
                        <section class="admin-card"><div class="admin-card-head"><h2>Хранилище</h2></div><div id="systemStorageDetails" class="admin-card-body system-detail-list"></div></section>
                    </div>
                </div>

                <div class="system-tab" data-system-panel="checks" hidden>
                    <section class="admin-card system-check-card">
                        <div class="admin-card-head">
                            <div><h2>Проверка системы</h2><p>Права на запись, обязательные файлы, расширения PHP и условия работы.</p></div>
                            <div class="admin-card-actions"><span id="systemCheckSummary" class="admin-status">Не проверено</span><button id="runSystemCheckBtn" class="btn secondary small" type="button">Проверить снова</button></div>
                        </div>
                        <div id="systemChecks" class="admin-card-body system-check-list"></div>
                    </section>
                    <div class="admin-grid">
                        <section class="admin-card"><div class="admin-card-head"><h2>База данных</h2></div><div id="systemDatabaseDetails" class="admin-card-body system-detail-list"></div></section>
                        <section class="admin-card"><div class="admin-card-head"><h2>Сервер и PHP</h2></div><div id="systemEnvironmentDetails" class="admin-card-body system-detail-list"></div></section>
                    </div>
                </div>

                <div class="system-tab" data-system-panel="access" hidden>
                    <section class="admin-card">
                        <div class="admin-card-head">
                            <div><h2>Доступ к калькулятору</h2><p>Закрывает интерфейс и API общим паролем для сотрудников.</p></div>
                            <span id="siteAccessStatus" class="admin-status">Выключен</span>
                        </div>
                        <form id="siteAccessForm" class="admin-card-body admin-form">
                            <label class="admin-toggle"><input id="siteAccessEnabled" name="enabled" type="checkbox" value="1"><span><strong>Спрашивать пароль при входе</strong><small>Посетитель без пароля увидит только окно входа.</small></span></label>
                            <div class="admin-form-row">
                                <label>Новый пароль доступа<input name="password" type="password" minlength="8" autocomplete="new-password" placeholder="Не меняется, если оставить пустым"></label>
                                <label>Повтор пароля<input name="password_confirm" type="password" minlength="8" autocomplete="new-password"></label>
                            </div>
                            <p class="hint">Это не пароль администратора. Вход сотрудника можно запомнить на устройстве на 30 дней.</p>
                            <div class="admin-form-actions"><button class="btn primary" type="submit">Сохранить доступ</button></div>
                        </form>
                    </section>
                    <section class="admin-card">
                        <div class="admin-card-head"><div><h2>Пароль администратора</h2><p>Не короче 8 символов.</p></div></div>
                        <form id="passwordForm" class="admin-card-body admin-form">
                            <label class="admin-form-narrow">Текущий пароль<input name="current_password" type="password" required autocomplete="current-password"></label>
                            <div class="admin-form-row">
                                <label>Новый пароль<input name="new_password" type="password" minlength="8" required autocomplete="new-password"></label>
                                <label>Повтор нового пароля<input name="new_password_confirm" type="password" minlength="8" required autocomplete="new-password"></label>
                            </div>
                            <div class="admin-form-actions"><button class="btn primary" type="submit">Сменить пароль</button></div>
                        </form>
                    </section>
                    <section class="admin-card">
                        <div class="admin-card-head"><h2>Безопасность</h2></div>
                        <div id="systemSecurityDetails" class="admin-card-body system-detail-list"></div>
                    </section>
                </div>

                <div class="system-tab" data-system-panel="branding" hidden>
                    <section class="admin-card">
                        <div class="admin-card-head"><div><h2>Оформление</h2><p>Название в шапке, тема и цвет интерфейса для всех пользователей.</p></div></div>
                        <form id="brandingForm" class="admin-card-body admin-form">
                            <div class="admin-form-row">
                                <label>Заголовок сайта<input id="brandingTitle" name="title" type="text" maxlength="120" required></label>
                                <label>Подзаголовок<input id="brandingSubtitle" name="subtitle" type="text" maxlength="160"></label>
                            </div>
                            <div class="admin-form-row">
                                <label>Тема<select id="brandingTheme" name="theme"><option value="light">Светлая</option><option value="dark">Тёмная</option><option value="system">Как в системе</option></select></label>
                                <label>Цвет интерфейса<select id="brandingAccent" name="accent"><option value="blue">Синий</option><option value="emerald">Изумрудный</option><option value="violet">Фиолетовый</option><option value="orange">Оранжевый</option><option value="red">Красный</option></select></label>
                            </div>
                            <div class="admin-form-actions"><button class="btn primary" type="submit">Сохранить оформление</button></div>
                        </form>
                    </section>
                    <section class="admin-card">
                        <div class="admin-card-head"><div><h2>Значок сайта</h2><p>Показывается во вкладке браузера. PNG, JPG или ICO, до 512 КБ.</p></div></div>
                        <div class="admin-card-body favicon-settings">
                            <div class="favicon-preview" id="faviconPreview">C2</div>
                            <div class="favicon-actions">
                                <label class="btn secondary file-button">Загрузить значок<input id="faviconInput" type="file" accept=".png,.jpg,.jpeg,.ico,image/png,image/jpeg,image/x-icon,image/vnd.microsoft.icon"></label>
                                <button id="removeFaviconBtn" class="btn secondary" type="button">Удалить</button>
                            </div>
                        </div>
                    </section>
                </div>

                <div class="system-tab" data-system-panel="events" hidden>
                    <section class="admin-card">
                        <div class="admin-card-head"><div><h2>Журнал событий</h2><p>Последние 50 действий: входы, сохранения, публикации, резервные копии.</p></div></div>
                        <div id="auditList" class="audit-list"></div>
                    </section>
                </div>
            </section>
        </main>
    </div>
</div>

<div id="adminModal" class="modal hidden" role="dialog" aria-modal="true">
    <div class="modal-card">
        <button class="modal-close" id="adminModalClose" aria-label="Закрыть">×</button>
        <div class="eyebrow">Переключение режима</div>
        <h2>Администратор</h2>
        <p class="muted">Введите пароль, заданный при установке.</p>
        <form id="adminLoginForm" class="stack-form">
            <label>Пароль<input id="adminPassword" name="password" type="password" required autofocus autocomplete="current-password"></label>
            <label class="remember-login-row">
                <input id="adminRemember" name="remember" type="checkbox" value="1">
                <span><strong>Запомнить вход</strong><small>На этом устройстве на 30 дней</small></span>
            </label>
            <button class="btn primary wide" type="submit">Войти</button>
        </form>
    </div>
</div>


<script src="assets/app.js?v=<?= $assetVersion ?>"></script>
<script src="assets/number-stepper.js?v=<?= $assetVersion ?>"></script>
</body>
</html>
