# Как выпустить релиз

## Публикация на GitHub

Архивы собираются скриптом (ниже), а релиз публикуется командой GitHub CLI
(`gh`, https://cli.github.com/) с компьютера владельца репозитория:

```bash
gh release create v<версия> \
  dist/calculator-v2-update-<версия>.zip \
  dist/calculator-v2-full-<версия>-clean-install.zip \
  --repo Song-krd/origamica_calc \
  --title "Калькулятор Оригамика V2 — <версия>" \
  --notes-file release-notes.md
```

Текст описания (`release-notes.md`: какой архив для чего, заметки к версии, контрольные суммы)
делает `php tools/release-notes.php --base-version=<версия base> > release-notes.md`.

## Вручную

Архивы собираются скриптом, а не вручную: так в пакет не забываются файлы (как корневой
`.htaccess` в 2.5.51) и не попадают лишние. Git не нужен — новая версия сравнивается
с полным архивом предыдущего релиза.

1. Внесите изменения. Код интерфейса правится в `frontend/app/*.js`, а не в `assets/app.js`
   (он собирается из этих частей; см. `docs/FRONTEND.md`).
2. Поднимите версию в `version.json` (и `schema_version`, если есть новая миграция).
   Новая миграция — файл `database/migrations/NNNN_название.sql`; её же структуру добавьте
   в `0001_initial.sql` и имя — в список миграций `Installer::seedInitialData()`.
3. Напишите `docs/release-<версия>.md`. Первая строка вида `# 2.7.0 — кратко` попадёт
   в описание пакета.
4. Если файл убран из продукта, но мог остаться на серверах, добавьте его в
   `tools/obsolete-files.txt` — каждый следующий пакет обновления будет его удалять.
5. Соберите, указав полный архив предыдущего релиза:

   ```bash
   php tools/build-release.php --base=calculator-v2-full-2.6.0-clean-install.zip
   ```

   Скрипт пересоберёт `assets/app.js` и остановится, если: версия не выросла; нет заметок
   к релизу; не проходит `php -l`, `node --check` или PHP-тесты; в полном архиве нет
   обязательного файла или `.htaccess`; в архив попал `local.php`, `installed.lock`, база
   или содержимое `storage/`.

6. Готовые архивы — в `dist/`:
   - `calculator-v2-full-<версия>-clean-install.zip` — для новой установки и как `--base`
     для следующего релиза (храните его);
   - `calculator-v2-update-<версия>.zip` — для раздела «Обновление». Он накопительный:
     ставится на любую версию начиная с base, включает новые миграции и список удаляемых файлов.

В продукт попадает вся папка проекта, кроме: `app/config/local.php`, `storage/installed.lock`,
содержимого `storage/` (кроме `.htaccess` и `.keep`), `dist/`, `.git/`, файлов `*.zip`,
`*.sqlite`, `*.log`.

Тесты, которым нужна настоящая база (`tests/history_service.php`, `tests/restore_safety.php`,
`tests/*.cjs`), скрипт пропускает. Их запускают вручную на отдельной тестовой установке
с `CALC_DISPOSABLE_TEST=1`.
