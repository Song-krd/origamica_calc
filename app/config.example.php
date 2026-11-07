<?php
declare(strict_types=1);

return [
    'db' => [
        'host' => 'localhost',
        'port' => 3306,
        'name' => 'calculator_v2',
        'user' => 'calculator',
        'password' => '',
        'prefix' => 'calc_',
    ],
    // Необязательно: выгрузка резервных копий на WebDAV (Synology). Только https://.
    // 'offsite' => ['url' => 'https://nas.example.com:5006/backups/', 'user' => '', 'password' => ''],
];
