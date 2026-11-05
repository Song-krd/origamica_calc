<?php
declare(strict_types=1);

/*
 * Собирает assets/ui.css из frontend/ui-map.php — аналог @apply без сборщика Node.
 *
 *   php tools/build-ui-css.php          — пересобрать
 *   php tools/build-ui-css.php --check  — только проверить, что ui.css актуален
 *
 * Для каждой утилиты из карты берётся её правило из assets/tailwind.css (вместе с вариантами
 * hover:, dark:, max-md: и т. п.), а класс утилиты заменяется списком селекторов из карты.
 * Правила выводятся в том же порядке, что в tailwind.css, и в том же слое utilities, поэтому
 * при конфликте свойств побеждает та же утилита, что побеждала, когда классы навешивал
 * ui-tailwind.js. Селекторы обёрнуты в :where(), чтобы не повышать специфичность.
 */

$root = dirname(__DIR__);
$check = in_array('--check', $argv ?? [], true);

$map = require $root . '/frontend/ui-map.php';
$css = (string)file_get_contents($root . '/assets/tailwind.css');

// utility => [selector, ...]
$selectorsByUtility = [];
foreach ($map as [$selector, $utilities]) {
    foreach (preg_split('/\s+/', trim($utilities)) ?: [] as $utility) {
        if ($utility === '') continue;
        $selectorsByUtility[$utility][] = $selector;
    }
}

$found = [];
$out = emitRules(topLevelRules(layerBody($css, 'utilities')), $selectorsByUtility, $found, '  ');

$missing = array_diff(array_keys($selectorsByUtility), array_keys($found));
$header = "/* СОБРАН из frontend/ui-map.php командой php tools/build-ui-css.php — не править вручную. */\n"
    . "/* Оформление интерфейса вне разделов администрирования (их оформляет admin.css). */\n";
$result = $header . "@layer utilities {\n" . implode("\n", $out) . "\n}\n";

if ($missing) {
    // Such utilities were never compiled into tailwind.css, so they never had any effect.
    $result .= "/* Утилиты из карты, которых нет в tailwind.css (ни на что не влияли): " . implode(' ', $missing) . " */\n";
}

$target = $root . '/assets/ui.css';
if ($check) {
    if (!is_file($target) || file_get_contents($target) !== $result) {
        fwrite(STDERR, "assets/ui.css не совпадает с frontend/ui-map.php — запустите php tools/build-ui-css.php.\n");
        exit(1);
    }
    echo "assets/ui.css совпадает с картой\n";
    exit(0);
}
file_put_contents($target, $result);
printf("assets/ui.css собран: %d правил, %d записей карты, %s КБ%s\n", count($out), count($map), number_format(strlen($result) / 1024, 0, ',', ' '),
    $missing ? '; нет в tailwind.css: ' . implode(' ', $missing) : '');

/**
 * Rewrites Tailwind rules for the utilities in the map. At-rules (@media, @supports) that group
 * several utilities are kept as wrappers around the rewritten rules they contain.
 * @param array<string,true> $found
 * @return list<string>
 */
function emitRules(array $rules, array $selectorsByUtility, array &$found, string $indent): array
{
    $out = [];
    foreach ($rules as $rule) {
        if (str_starts_with($rule['prelude'], '@')) {
            $inner = emitRules(topLevelRules($rule['body']), $selectorsByUtility, $found, $indent . '  ');
            if ($inner) $out[] = "{$indent}{$rule['prelude']} {\n" . implode("\n", $inner) . "\n{$indent}}";
            continue;
        }
        $utility = utilityOf($rule['prelude']);
        if ($utility === null || !isset($selectorsByUtility[$utility])) continue;
        $found[$utility] = true;
        $list = implode(', ', array_map(
            static fn(string $s) => ':is(' . $s . '):not(.admin-view *)',
            array_unique($selectorsByUtility[$utility])
        ));
        $prelude = str_replace('.' . escapeClass($utility), ':where(' . $list . ')', $rule['prelude'], $replaced);
        if ($replaced !== 1) throw new RuntimeException("Не удалось заменить класс {$utility} в правиле {$rule['prelude']}");
        $out[] = "{$indent}/* {$utility} */\n{$indent}{$prelude} {" . $rule['body'] . "}";
    }
    return $out;
}

function layerBody(string $css, string $layer): string
{
    $pos = strpos($css, "@layer {$layer} {");
    if ($pos === false) throw new RuntimeException("В tailwind.css нет @layer {$layer}.");
    $open = strpos($css, '{', $pos);
    $close = matchingBrace($css, $open);
    return substr($css, $open + 1, $close - $open - 1);
}

/** @return list<array{prelude:string, body:string}> */
function topLevelRules(string $css): array
{
    $rules = [];
    $i = 0;
    $len = strlen($css);
    while ($i < $len) {
        $open = strpos($css, '{', $i);
        if ($open === false) break;
        $close = matchingBrace($css, $open);
        $rules[] = ['prelude' => trim(substr($css, $i, $open - $i)), 'body' => substr($css, $open + 1, $close - $open - 1)];
        $i = $close + 1;
    }
    return $rules;
}

function matchingBrace(string $css, int $open): int
{
    $depth = 0;
    $len = strlen($css);
    for ($i = $open; $i < $len; $i++) {
        $c = $css[$i];
        if ($c === '\\') { $i++; continue; }
        if ($c === '"' || $c === "'") { $end = strpos($css, $c, $i + 1); $i = $end === false ? $len : $end; continue; }
        if ($c === '{') $depth++;
        elseif ($c === '}' && --$depth === 0) return $i;
    }
    throw new RuntimeException('Несбалансированные скобки в tailwind.css.');
}

/** First class in a Tailwind selector is the utility itself (e.g. `.hover\:bg-x:hover`, `:where(.space-y-1 > …)`). */
function utilityOf(string $prelude): ?string
{
    if (!preg_match('/\.((?:\\\\.|[A-Za-z0-9_-])+)/', $prelude, $m)) return null;
    return preg_replace('/\\\\(.)/', '$1', $m[1]);
}

function escapeClass(string $class): string
{
    $out = '';
    $len = strlen($class);
    for ($i = 0; $i < $len; $i++) {
        $c = $class[$i];
        $out .= preg_match('/[A-Za-z0-9_\-\x80-\xff]/', $c) ? $c : '\\' . $c;
    }
    // Tailwind escapes a leading digit differently; not used by our map.
    return $out;
}
