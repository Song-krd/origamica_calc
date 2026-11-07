<?php
declare(strict_types=1);

// Разбор поискового запроса истории — без БД: слова, основы русских слов, фразы, номер, телефон.
require_once dirname(__DIR__) . '/app/Bootstrap.php';
\CalcV2\Bootstrap::boot(false, false);

use CalcV2\Calculation\HistoryService;

$likes = static fn(string $q): array => array_map(static fn(array $t): string => $t['like'], HistoryService::searchTerms($q));

// Основа слова: падежные формы сходятся к одной подстроке.
foreach ([['Иванову', 'иванов'], ['иванова', 'иванов'], ['брошюры', 'брошюр'], ['календарей', 'календар'],
          ['матовая', 'матов'], ['глянцевой', 'глянцев'], ['визитки', 'визитк'], ['ламинацией', 'ламинац']] as [$word, $stem]) {
    assert(HistoryService::stem(mb_strtolower($word)) === $stem, "основа {$word}");
    assert(str_contains(mb_strtolower($word), $stem));
}
// Короткие слова, латиница и числа не меняются; основа не короче четырёх букв.
assert(HistoryService::stem('мат') === 'мат');
assert(HistoryService::stem('кожа') === 'кожа');
assert(HistoryService::stem('a4') === 'a4');
assert(HistoryService::stem('4+0') === '4+0');
assert(mb_strlen(HistoryService::stem('бумаги')) >= 4);

// Несколько слов — несколько условий; знаки препинания по краям отбрасываются.
assert($likes('Иванову, визитки') === ['иванов', 'визитк']);
// Фраза в кавычках — целиком и без отбрасывания окончаний.
assert($likes('"мелованная 150" «Ромашка ООО»') === ['мелованная 150', 'ромашка ооо']);
// Повтор слова не дублирует условие.
assert($likes('визитки визитки') === ['визитк']);
// Не больше восьми слов.
assert(count(HistoryService::searchTerms('a b c d e f g h i j k')) === 8);
assert(HistoryService::searchTerms('   ') === []);

// «№ 15» и «#15» — только номер записи.
$id = HistoryService::searchTerms('№15');
assert(count($id) === 1 && $id[0]['id'] === 15 && $id[0]['id_only'] === true);
$id = HistoryService::searchTerms('#007');
assert($id[0]['id'] === 7 && $id[0]['id_only'] === true);
$mixed = HistoryService::searchTerms('№ 15 визитки');
assert(array_map(static fn(array $t) => [$t['like'], $t['id']], $mixed) === [['15', 15], ['визитк', null]]);

// Число целиком — номер или текст; телефон целиком — по цифрам, на слова не делится.
$number = HistoryService::searchTerms('512');
assert(count($number) === 1 && $number[0]['id'] === 512 && $number[0]['id_only'] === false && $number[0]['like'] === '512');
$phone = HistoryService::searchTerms('+7 (999) 123-45-67');
assert(count($phone) === 1 && $phone[0]['phone'] === '79991234567' && $phone[0]['id'] === null);
$digits = HistoryService::searchTerms('9991234567');
assert($digits[0]['phone'] === '9991234567' && $digits[0]['id'] === 9991234567);
assert(HistoryService::searchTerms('123')[0]['phone'] === '', 'три цифры — не телефон');

// Символы LIKE не теряются при разборе (экранирование — при построении SQL).
assert($likes('100%_') === ['100%_']);
// Управляющие символы не попадают в запрос.
assert($likes("визитки\x00\x07") === ['визитк']);

echo "history search: ok\n";
