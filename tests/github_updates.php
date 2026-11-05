<?php
declare(strict_types=1);
require_once __DIR__.'/../app/Update/GitHubHttpClient.php';
require_once __DIR__.'/../app/Update/GitHubUpdater.php';
use CalcV2\Update\GitHubUpdater;
use CalcV2\Update\GitHubHttpClient;

function failGitHub(callable $fn, string $expected): void {
    try { $fn(); } catch (RuntimeException $e) {
        assert(str_contains($e->getMessage(),$expected),$e->getMessage()); return;
    }
    throw new RuntimeException('Expected failure: '.$expected);
}
$root=sys_get_temp_dir().'/calc-github-'.bin2hex(random_bytes(6));
mkdir($root.'/storage/tmp',0775,true);
mkdir($root.'/storage/updates',0775,true);
$token='github_pat_test_only_1234567890';
$zipPath=$root.'/fixture.zip';
$zip=new ZipArchive();$zip->open($zipPath,ZipArchive::CREATE);
$zip->addFromString('manifest.json',json_encode(['version'=>'2.15.0','requires'=>['app'=>'>=2.14.1 <2.15.0']]));
$zip->addFromString('files/version.json',json_encode(['version'=>'2.15.0','schema_version'=>5]));
$zip->close();$package=file_get_contents($zipPath);
$release=static function(string $v,int $id=15) use ($package): array {
    return ['tag_name'=>'v'.$v,'draft'=>false,'prerelease'=>false,'body'=>'Changes <script>alert(1)</script>',
        'assets'=>[['name'=>'calculator-v2-update-'.$v.'.zip','state'=>'uploaded','id'=>$id,
        'size'=>strlen($package),'digest'=>'sha256:'.hash('sha256',$package)]]];
};
$rows=[$release('2.16.0',16),$release('2.15.0'),$release('2.14.1',14),
    array_replace($release('2.17.0'),['prerelease'=>true]),array_replace($release('2.18.0'),['draft'=>true]),['tag_name'=>'main']];
$requests=[];$applied=0;$download=$package;
$request=function(string $url,string $auth,string $accept,int $limit,?string $dest) use (&$requests,&$rows,&$download,$token): string {
    assert($auth===$token);
    $requests[]=$url;
    if ($dest!==null) { assert(str_ends_with($url,'/releases/assets/15'));file_put_contents($dest,$download);return ''; }
    assert(str_ends_with($url,'/releases?per_page=100'));
    return json_encode($rows,JSON_THROW_ON_ERROR);
};
$apply=function(string $path) use (&$applied,$package): array {
    assert(file_get_contents($path)===$package);$applied++;return ['version'=>'2.15.0','backup_id'=>1];
};
try {
    $updater=new GitHubUpdater($root,['version'=>'2.14.1'],$request,$apply);
    assert($updater->check()['configured']===false && !$requests);
    $updater->saveToken($token);
    assert((fileperms($root.'/storage/updates/github-access.json')&0777)===0600);
    $status=$updater->check();
    assert($status['available'] && $status['intermediate']);
    assert($status['latest_version']==='2.16.0' && $status['release']['version']==='2.15.0');
    assert(!str_contains(json_encode($status),$token));
    $n=count($requests);$updater->check();assert(count($requests)===$n,'catalog is cached');
    $updater->check(true);assert(count($requests)===$n+1,'forced check bypasses cache');
    assert($updater->install('2.15.0')['backup_id']===1 && $applied===1);
    assert(glob($root.'/storage/tmp/github-update-*.zip')===[],'successful download cleaned');
    failGitHub(fn()=>$updater->install('2.16.0'),'изменился');
    $download=str_repeat('x',strlen($package));
    failGitHub(fn()=>$updater->install('2.15.0'),'контрольная сумма');
    assert($applied===1 && glob($root.'/storage/tmp/github-update-*.zip')===[]);
    $download=$package.'extra';
    failGitHub(fn()=>$updater->install('2.15.0'),'не полностью');
    $download=$package;
    // An authentic asset in the wrong release must not reach the existing installer.
    $rows=[$release('2.15.1')];
    failGitHub(fn()=>$updater->install('2.15.1'),'не соответствует');
    assert($applied===1);
    $rows=[$release('2.15.0')];unset($rows[0]['assets'][0]['digest']);
    failGitHub(fn()=>$updater->install('2.15.0'),'проверенного ZIP');
    $rows=[$release('2.14.1')];
    assert($updater->check(true)['available']===false);
    $rows=[];assert($updater->check(true)['available']===false);
    failGitHub(fn()=>$updater->saveToken("bad\r\nAuthorization: injected"),'действительный');
    $updater->disconnect();assert(!$updater->check()['configured']);
    assert(!is_file($root.'/storage/tmp/github-releases.json'));
    $bad=new GitHubUpdater($root,['version'=>'2.14.1'],fn()=>'{broken',$apply);
    failGitHub(fn()=>$bad->saveToken($token),'некорректный список');
    assert(!is_file($root.'/storage/updates/github-access.json'));
    $host=new ReflectionMethod(GitHubHttpClient::class,'allowedHost');$http=new GitHubHttpClient();
    foreach (['http://api.github.com','https://api.github.com.evil.test','https://127.0.0.1',
        'https://user:password@api.github.com','https://github.com:444/file','file:///etc/passwd'] as $url) {
        failGitHub(fn()=>$host->invoke($http,$url),'Недопустимый адрес');
    }
    assert($host->invoke($http,'https://release-assets.githubusercontent.com/a?signature=example')==='release-assets.githubusercontent.com');
    echo "GitHub updates: catalog, sequential versions, cache, token privacy, checksum, ZIP identity and URL restrictions OK\n";
} finally {
    $it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($it as $f) $f->isDir()?rmdir($f->getPathname()):unlink($f->getPathname());rmdir($root);
}
