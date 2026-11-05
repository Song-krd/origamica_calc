<?php
declare(strict_types=1);
namespace CalcV2 {
    // Isolated installation: no production paths, configuration or database.
    final class Bootstrap {
        public static string $testRoot;
        public static function root(): string { return self::$testRoot; }
    }
}
namespace {
    require_once __DIR__.'/../app/Update/UpdateService.php';
    $root=sys_get_temp_dir().'/calc-update-lock-'.bin2hex(random_bytes(6));
    mkdir($root.'/storage/tmp',0775,true);
    \CalcV2\Bootstrap::$testRoot=$root;
    file_put_contents($root.'/version.json',json_encode(['version'=>'2.15.0','schema_version'=>5]));
    $zipPath=$root.'/old.zip';$zip=new ZipArchive();$zip->open($zipPath,ZipArchive::CREATE);
    $zip->addFromString('manifest.json',json_encode(['version'=>'2.14.1']));$zip->close();
    $lock=fopen($root.'/storage/tmp/update-install.lock','c');
    $service=new \CalcV2\Update\UpdateService();
    try {
        assert(flock($lock,LOCK_EX|LOCK_NB));
        try { $service->applyPackage($zipPath); throw new LogicException('Concurrent install was allowed'); }
        catch (RuntimeException $e) { assert(str_contains($e->getMessage(),'уже устанавливается')); }
        flock($lock,LOCK_UN);
        // Failure before backup/DB must still release the shared installation lock.
        try { $service->applyPackage($zipPath); throw new LogicException('Downgrade was allowed'); }
        catch (RuntimeException $e) { assert(str_contains($e->getMessage(),'должна быть новее')); }
        assert(flock($lock,LOCK_EX|LOCK_NB),'Lock leaked after validation failure');
        flock($lock,LOCK_UN);
        echo "Update lock: concurrent install rejected; lock released on failure OK\n";
    } finally {
        fclose($lock);
        unlink($root.'/storage/tmp/update-install.lock');unlink($zipPath);unlink($root.'/version.json');
        rmdir($root.'/storage/tmp');rmdir($root.'/storage');rmdir($root);
    }
}
