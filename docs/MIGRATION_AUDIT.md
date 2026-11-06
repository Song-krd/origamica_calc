# Аудит `calc.rar`

> Исторический аудит legacy-архива. Архив не предполагается доступным в текущем checkout. Восемь модулей уже реализованы; актуальный статус — [PROJECT_CONTEXT](PROJECT_CONTEXT.md), правила расчёта — [MARKUP](MARKUP.md). Выводы ниже относятся к этапу переноса.

Источник: загруженный архив `calc.rar`.

## Цифровая печать

| Файл | Строк | Размер |
|---|---:|---:|
| `cifra/app-main.js` | 141 | 5 294 B |
| `cifra/calculator-core.js` | 156 | 7 179 B |
| `cifra/config.js` | 705 | 24 446 B |
| `cifra/modules/sheet-module.js` | 1 143 | 49 602 B |
| `cifra/modules/notepad-module.js` | 753 | 33 484 B |
| `cifra/modules/brochure-module.js` | 912 | 46 449 B |
| `cifra/modules/calendar-module.js` | 1 737 | 100 141 B |
| `cifra/result-display.js` | 1 776 | 92 783 B |

Найденные продуктовые модули: **sheet, notepad, brochure, calendar**.

Конфигурация цифры импортирована в seed `database/seeds/digital.json`. Функции из `config.js` в seed не переносятся: они относятся к расчётной логике и должны быть реализованы в серверном Calculation Engine.

## Широкоформатная печать

| Файл | Строк | Размер |
|---|---:|---:|
| `shirka/access-control.js` | 334 | 13 869 B |
| `shirka/app-main.js` | 154 | 5 229 B |
| `shirka/calculator-core.js` | 900 | 34 506 B |
| `shirka/config.js` | 1 249 | 39 886 B |
| `shirka/modules/film-module.js` | 778 | 25 859 B |
| `shirka/modules/banner-module.js` | 680 | 28 729 B |
| `shirka/modules/other-module.js` | 702 | 23 229 B |
| `shirka/modules/sticker-module.js` | 952 | 44 802 B |
| `shirka/result-display.js` | 708 | 35 729 B |

Найденные продуктовые модули: **film, banner, other, stickers**.

Широкоформатная конфигурация уже имеет полезное разделение на поставщиков, материалы, качества, рулоны, операции и ценовые профили. Итоговый runtime-объект `CONFIG.SHIRKA` импортирован в `database/seeds/wideformat.json`.

## Ключевые выводы для миграции

- Расчётную логику нельзя переносить как часть JSON-конфига.
- `result-display.js` цифры содержит слишком много ответственности; в V2 финансовый расчёт должен выполняться сервером до рендера.
- Для широкоформатки необходимо сохранить логику сравнения поставщиков, рулонов, поворота, оплачиваемой площади, перерасхода и постобработки.
- Каждый модуль переносится только после создания набора эталонных production-расчётов.
