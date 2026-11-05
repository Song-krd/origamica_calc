# Подтверждённый контекст Calculator V2

Срез: 2026-11-05; исходный HEAD `711557f52eb367b5be7c25f66d5e5da3fa62ef45`.
Это восстановление по файлам и Git, а не новая сводка Claude.

## Версия и Git

- `version.json`: приложение **2.13.0**, схема **5**, канал `stable`, build `2026-11-05-config-print-markup`.
- Локальная ветка `work`; до создания этих документов рабочее дерево чистое, незакоммиченных изменений не было. Ничего не сбрасывалось.
- Read-only `git ls-remote origin` подтвердил: удалённые `main` и `refs/tags/v2.13.0` указывают на тот же полный SHA. Локальных тегов и remote-tracking веток в этом checkout не было; это не отсутствие удалённых тегов.
- `CLAUDE.md` и `AGENTS.md` при поиске в доступном `/workspace` не найдены. Есть `.claude/skills/ui-ux-pro-max/` и `skills-lock.json`; они сохранены без изменений. Теперь добавлен корневой `AGENTS.md`.

## Архитектура и точки входа

| Область | Реализация |
| --- | --- |
| Страницы | `index.php` — интерфейс и формы; `install.php` — первоначальная установка |
| HTTP API | `api.php?action=...`; `app/Http/Request.php`, `JsonResponse.php` |
| Инициализация | `app/Bootstrap.php`: автозагрузка CalcV2, сессия, проверка установки, Europe/Moscow |
| База | `app/Database.php`: PDO MySQL; локальные параметры в игнорируемом `app/config/local.php` |
| Расчёты | `app/Calculation/CalculationService.php` направляет запросы в Digital и Wideformat |
| Прайс | `app/Configuration/`: ConfigRepository, ConfigVersionService, ConfigTransfer, WideformatValidator |
| Доступ | `app/Security/`: режим администратора, общий пароль доступа, CSRF, remember-токены, ограничение попыток входа |
| Сервисные функции | HistoryService, BackupService, UpdateService, SystemService, AuditLog |
| Интерфейс | `frontend/app/*.js` → `assets/app.js`; `frontend/styles/*.css` → `assets/app.css` |
| Старые базовые стили | `frontend/ui-map.php` → `assets/ui.css`, готовый Tailwind, `assets/forms.css` |

Стек: PHP >=8.1 без фреймворка/Composer, MySQL/MariaDB, HTML и обычный JavaScript, CSS; Node.js нужен для браузерных тестов и отдельных инструментов, не для сервера. PHP: PDO/pdo_mysql, JSON, mbstring, zip; fileinfo для значка сайта. Для production документирован Apache с `.htaccess`. Встроенный PHP-сервер предназначен для локальной разработки и не применяет защиту каталогов из `.htaccess`.

## Реализовано в коде

Все восемь модулей имеют ветки `meta()` и `calculate()` в CalculationService, отдельные PHP-калькуляторы, формы/JS и тесты:

| Модуль API | Назначение | PHP-класс |
| --- | --- | --- |
| sheet | Листовая продукция | Digital/SheetCalculator |
| notepad | Блокноты | Digital/NotepadCalculator |
| brochure | Брошюры | Digital/BrochureCalculator |
| calendar | Календари | Digital/CalendarCalculator |
| film | Плёнка | Wideformat/FilmCalculator |
| banner | Баннеры | Wideformat/BannerCalculator |
| other | Прочие широкоформатные материалы | Wideformat/OtherCalculator |
| stickers | Стикеры | Wideformat/StickerCalculator |

- Менеджер получает клиентскую цену; администратор — дополнительные финансовые данные. Это режимы, а не полноценная система персональных аккаунтов. Есть отдельная необязательная защита входа для сотрудников.
- Широкоформат: поставщики, материалы и предложения, качества, рулоны, профили постобработки; редактор `42-config-wideformat.js` содержит добавление/удаление поставщиков, добавление/дублирование/удаление материалов. Серверная валидация — WideformatValidator; общий расчёт — WideformatCore.
- Конфигурация: пять JSON-документов `digital`, `wideformat`, `system`, `module_catalog`, `copy_templates` в БД. Seeds служат первоначальной установке, не являются текущим production-прайсом.
- Есть черновик, публикация, сравнение и откат новой редакцией; обычное применение настроек также создаёт новую опубликованную редакцию, проверяет checksum и архивирует предыдущую.
- Импорт/экспорт `origamica-config-v1`: предварительная проверка и атомарное применение пяти документов с проверкой ожидаемой редакции (`ConfigTransfer`).
- История скопированных расчётов, поиск и пересчёт по текущему прайсу; шаблоны клиентского и внутреннего текста.
- «Система»: диагностика, пароль доступа, пароль администратора, оформление/значок, журнал. Есть ZIP backup/restore и обновление с миграциями/откатом.
- Общий UI: токены, светлая/тёмная тема, общий блок цены и копирования. Большинство модулей используют общий цикл запроса; листовой модуль сохраняет отдельный цикл отмены запроса (`docs/FRONTEND.md`).
- Последний коммит 2.13.0 касается редактора тиражей/цен печати/групп бумаги/раскладки/наценок. `SheetOptions::normalize()` материализует отсутствующие прямые цены из коэффициентов; это часть поведения, которую нужно сохранять при будущих изменениях.

## БД и релизы

Миграции: `0001_initial.sql`, `0002_admin_remember_tokens.sql`, `0003_copy_templates.sql`, `0004_private_access_branding.sql`, `0005_history_login_throttle.sql`. Первоначальная схема уже включает структуру актуальной установки; Installer регистрирует все пять миграций. Версия приложения, схема и редакция прайса независимы.

Основные таблицы с префиксом `calc_`: system_settings, config_versions/config_documents, calculations, audit_log, backups, app_releases/app_migrations, remember/access tokens, login_attempts. Рабочая БД пользователя не исследовалась.

Релизная цепочка подтверждена `.github/workflows/release.yml`: push в `main` с изменением `version.json` либо ручной workflow → скачать полный ZIP последнего GitHub Release → `tools/build-release.php` → опубликовать full/update ZIP через `gh release create`. CI использует PHP 8.2 и Node 22. Сборщик может пересобирать отслеживаемые assets; при восстановлении контекста не запускался.

По словам пользователя, релизы хранятся в GitHub, файлов на его компьютере нет. Наличие тега 2.13.0 подтверждено, но доступность Release и ZIP-артефактов не подтверждена: запрос `/releases/latest` вернул HTTP 404. Это не доказывает отсутствие релиза: Git-доступ и доступ к страницам/API имеют разную авторизацию. Ничего не публиковалось.

## Расхождения и границы уверенности

- `docs/ARCHITECTURE.md` содержит исторические версии 2.0.0-dev.1/схема 1, четыре scope без copy_templates и старое утверждение о MODX-production. Они не определяют текущее состояние.
- `docs/FLOWBITE_UI.md` ссылается на удалённый `assets/admin.css`; актуальные стили администрирования — `frontend/styles/70-admin.css`. Ориентир — код и `docs/FRONTEND.md`.
- `database/seeds/module_catalog.json` сохраняет `status: legacy` и ссылки на исходный архив. Реализация восьми модулей подтверждается CalculationService, а не этой меткой.
- Несмотря на общее правило неизменности опубликованных редакций, `ConfigRepository::document()` может нормализовать и перезаписать copy_templates в published/draft при чтении. Это подтверждённое исключение, не исправленное в этой задаче.
- Нет новой сводки Claude, подтверждённой незавершённой продуктовой задачи, production-экспорта цен или эталонных заказов. Полное совпадение всех формул с production не установлено; проходящие тесты не доказывают его.

## Проверки

В ходе восстановления повторно прошли: 12 PHP-файлов тестов без БД с assertions, `tools/check.php`, обе проверки `--check` сборок, `node --check assets/app.js`. Исходники, цены и схема не менялись.

Ранее в этой же облачной среде при onboarding прошли 14 PHP-тестов, включая БД, и `browser_workflows.cjs` на отдельной одноразовой установке. При восстановлении контекста тесты, меняющие данные, повторно не запускались. `configuration_workflows.cjs` и `wideformat_editor.cjs` здесь не выполнялись; заявления старых release notes об их прохождении — исторические сведения.

Текущая облачная среда имеет PHP 8.4/MariaDB в `/workspace/.origamica-env`, вне checkout; это тестовые данные, не production. Установка и startup сохранены ранее в черновике среды, публикация/восстановление новой задачи не подтверждены. Не переносить секреты из локальных файлов в документацию.
