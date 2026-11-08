# Проверки и тестовые данные

Команды выполняются из корня проекта. Для локальной разработки нужны PHP,
необходимые расширения из README и Node.js для проверки JS. Пути конкретной
облачной машины не являются частью настройки проекта.

## Базовая проверка программных изменений

```bash
php tools/check.php
php tools/build-assets.php --check
php tools/build-ui-css.php --check
node --check assets/app.js
```

Если изменены исходники frontend, сначала `php tools/build-assets.php`.
При изменении frontend/ui-map.php — `php tools/build-ui-css.php`.
Проверяйте PHP-синтаксис изменённых PHP-файлов командой `php -l путь.php`.

## PHP-тесты без рабочей БД

```bash
for t in tests/*.php; do
  case "$t" in
    tests/history_service.php|tests/restore_safety.php|tests/proposal_service.php) continue ;;
  esac
  php -d zend.assertions=1 -d assert.exception=1 "$t" || exit 1
done
```

Не используйте цикл, который запускает все PHP-файлы без исключений.
Assertions обязательны: часть проверок реализована через assert().
Сборщик релиза также включает assertions и пропускает два теста с БД.

| Область | Тесты |
|---|---|
| Калькуляторы | sheet_engine, notepad_engine, brochure_engine, calendar_engine, wideformat_film_engine, wideformat_banner_engine, wideformat_other_engine, wideformat_sticker_engine, laser_engine |
| Наценка и валидация | markup_policy, print_tier_monotonic, wideformat_catalog |
| Сроки и базовые проверки | production_times, smoke |
| Общий налог и доп. услуги | system_settings |
| Сравнение тиражей и предложения (без БД) | compare_proposal |
| Разбор поискового запроса истории: слова, основы, фразы, номер, телефон | history_search |
| Аудит | audit_client, audit_geoip |
| Таблица политик API (метод, доступ, CSRF; совпадение с api.php) | api_policy |
| Обновления | update_manifest, update_lock, github_updates |
| Выгрузка копий на WebDAV (локальный сервер PUT) | offsite_backup |

Названия в таблице — PHP-файлы в tests/. Тесты без БД подключают классы через
`Bootstrap::autoload()`, отдельные `require_once` в коде приложения не нужны.
Таблица «Восемь калькуляторов» — калькуляторы с отдельными тестами; девятый, laser, проверяет laser_engine. Тесты обновления используют временные
фикстуры и тестовые сетевые ответы; настоящий GitHub-токен и рабочая БД не нужны.
Это не доказательство доступности GitHub на сервере пользователя.

## Только одноразовая установка

history_service.php, proposal_service.php, restore_safety.php и tests/*.cjs меняют данные. Создайте
отдельную установку с отдельной БД и тестовыми паролями; не указывайте рабочие
подключения. CALC_DISPOSABLE_TEST=1 — подтверждение выбора среды, а не sandbox.

```bash
CALC_DISPOSABLE_TEST=1 php -d zend.assertions=1 -d assert.exception=1 tests/history_service.php
CALC_DISPOSABLE_TEST=1 php -d zend.assertions=1 -d assert.exception=1 tests/restore_safety.php
```

proposal_service.php публикует новую редакцию прайса и пишет в историю; без
`CALC_DISPOSABLE_TEST=1` он завершается без действий. restore_safety.php оставляет таблицу calc_unrelated_test. Перед повтором
очищайте только собственную одноразовую среду.

Браузерным сценариям нужны Node.js, playwright-core и Chromium. Пример:

```bash
CALC_DISPOSABLE_TEST=1 CALC_TEST_URL=http://127.0.0.1:8080/index.php \
CALC_TEST_PASSWORD='<пароль пользователя admin>' \
CALC_TEST_MANAGER_LOGIN=manager CALC_TEST_MANAGER_PASSWORD='<пароль менеджера>' \
CHROME_PATH=/путь/к/chrome node tests/browser_workflows.cjs
```

С 2.30.0 вход всегда личный: сценарии входят через `access.login` как `admin`
(`CALC_TEST_PASSWORD`) и как менеджер (`CALC_TEST_MANAGER_LOGIN`, по умолчанию `manager`,
и `CALC_TEST_MANAGER_PASSWORD`). Менеджера в одноразовой установке заранее создаёт
администратор («Система → Пользователи»). `restore_safety.php` проверяет и восстановление
копии без таблиц пользователей (копии до 2.30.0).

Аналогичные сценарии: configuration_workflows.cjs, wideformat_editor.cjs, proposal_workflows.cjs
(сравнение, предложения и комментарии на компьютере и телефоне, печатная форма `print.php`;
`CALC_TEST_PASSWORD` включает режим администратора и проверку, что менеджер не открывает чужое предложение).
Каждый сценарий рассчитан на **свежую** одноразовую установку: повторный запуск на той же БД
может упасть (например, `browser_workflows.cjs` вводит цену, уже сохранённую прошлым прогоном,
и кнопка «Сохранить» остаётся неактивной). С 2.25.2 сценарии сами заполняют пустые формы
цифровой печати (пустое начальное состояние с 2.23.0) помощником `fillCalculator`.
Если нет `playwright-core`, сценарий proposal_workflows.cjs использует `playwright`.
Пароль задаётся в окружении тестового запуска, не коммитится и не печатается.
Проверьте параметры в начале конкретного сценария перед выполнением.

## Как сообщать результаты

Указывайте реально запущенные проверки, среду и ограничения. Исторические
release notes не доказывают прохождение тестов после новых изменений.
Тесты на seed-конфигурации не доказывают правильность рабочего прайса;
для изменения формул нужен согласованный набор эталонных заказов.
Для документации достаточно сверки с кодом, проверки ссылок и состава diff.
