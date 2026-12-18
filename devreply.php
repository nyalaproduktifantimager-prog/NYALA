<?php
// devreply.php v5 - UNGGAH MENIMPA di root repo (sejajar index.html).
// Kanal balasan personal (ticket=ts) + siaran announce + inbox feedback mandiri.
// v5: tombstone hapus/pulihkan feedback (fbdelete/fbundelete) agar inbox view.php bisa CRUD aman.
header('Content-Type: application/json');
define('DEV_TOKEN', 'nyala-dev-2026-ganti-ini'); // samakan dengan token di konsol
$base = __DIR__ . '/../analytics-nyala';
if (!is_writable($base)) $base = __DIR__;
$store = $base . '/devreply-store.json';
$registry = $base . '/devreply-registry.json';
$tomb = $base . '/devreply-tomb.json';
$fbdir = __DIR__ . '/../analytics-nyala/feedback-nyala';

function dr_load($f){ $j = json_decode((string)@file_get_contents($f), true); return is_array($j) ? $j : array(); }
function dr_save($f, $a){ return @file_put_contents($f, json_encode($a)) !== false; }
function dr_norm_ts($v){ $n = (int)$v; if ($n > 0 && $n < 100000000000) $n = $n * 1000; return $n; }
function dr_rows(&$out, $node){
    if (!is_array($node)) return;
    if (isset($node['ts']) && (isset($node['message']) || isset($node['msg']) || isset($node['excerpt']))) {
        $node['ts'] = dr_norm_ts($node['ts']); $out[] = $node; return;
    }
    foreach ($node as $v) { if (is_array($v)) dr_rows($out, $v); }
}
function dr_scan($dir){
    $found = array(); $rows = array();
    if (!is_dir($dir)) return array($found, $rows);
    $it = @scandir($dir);
    if (!is_array($it)) return array($found, $rows);
    foreach ($it as $name) {
        if ($name === '.' || $name === '..') continue;
        $path = $dir . '/' . $name;
        if (is_dir($path)) { $sub = dr_scan($path); $found = array_merge($found, $sub[0]); $rows = array_merge($rows, $sub[1]); continue; }
        if (!preg_match('/\.(json|txt|log)$/i', $name)) continue;
        if (strpos($name, 'devreply') === 0) continue;
        $raw = (string)@file_get_contents($path);
        $before = count($rows);
        $j = json_decode($raw, true);
        if (is_array($j)) { dr_rows($rows, $j); }
        else { foreach (preg_split('/\r?\n/', $raw) as $line) { $lj = json_decode($line, true); if (is_array($lj)) dr_rows($rows, $lj); } }
        $found[] = array('name' => $name, 'rows' => count($rows) - $before, 'bytes' => strlen($raw));
    }
    return array($found, $rows);
}
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';

if ($method === 'GET') {
    $action = isset($_GET['action']) ? $_GET['action'] : 'pull';
    $all = dr_load($store);

    if ($action === 'adminlist') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err','why'=>'token')); exit; }
        echo json_encode(array('status'=>'ok','items'=>array_values($all))); exit;
    }
    if ($action === 'diag') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err','why'=>'token')); exit; }
        $scan = dr_scan($fbdir);
        echo json_encode(array('status'=>'ok','storeWritable'=>is_writable(dirname($store)),'storePath'=>basename(dirname($store)).'/'.basename($store),'registryCount'=>count(dr_load($registry)),'replyCount'=>count($all),'tombCount'=>count(dr_load($tomb)),'fbDirExists'=>is_dir($fbdir),'files'=>$scan[0])); exit;
    }
    if ($action === 'feedbacks') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err','why'=>'token')); exit; }
        $scan = dr_scan($fbdir);
        $rows = $scan[1];
        foreach (dr_load($registry) as $r) { $r['ts'] = dr_norm_ts($r['ts']); $rows[] = $r; }
        $tombs = dr_load($tomb);
        $seen = array(); $uniq = array();
        foreach ($rows as $r) {
            $k = (string)(isset($r['ts']) ? $r['ts'] : '');
            if ($k === '' || isset($seen[$k]) || in_array($k, $tombs, true)) continue;
            $seen[$k] = 1; $uniq[] = $r;
        }
        usort($uniq, function($a, $b){ return ((int)$b['ts']) - ((int)$a['ts']); });
        echo json_encode(array('status'=>'ok','items'=>array_slice($uniq, 0, 200),'files'=>$scan[0])); exit;
    }

    $tickets = isset($_GET['tickets']) ? array_filter(explode(',', $_GET['tickets']), 'strlen') : array();
    $since = isset($_GET['since']) ? (int)$_GET['since'] : 0;
    $out = array();
    foreach ($all as $e) {
        $t = isset($e['ticket']) ? (string)$e['ticket'] : '';
        $k = isset($e['kind']) ? $e['kind'] : '';
        $isAnnounce = ($t === '*' && $k === 'announce');
        $isMine = ($t !== '*' && $t !== '' && in_array($t, $tickets, true));
        if (!$isAnnounce && !$isMine) continue;
        if ((int)$e['ts'] <= $since) continue;
        $out[] = $e;
    }
    echo json_encode(array('status'=>'ok','items'=>$out)); exit;
}

if ($method === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true);
    if (!is_array($in)) { echo json_encode(array('status'=>'err')); exit; }
    $action = isset($in['action']) ? $in['action'] : 'push';

    if ($action === 'register') {
        $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '?';
        $lock = $base . '/.devreply_reg_lock.json';
        $lk = dr_load($lock); $t = time(); $key = 'r|' . $ip;
        if (isset($lk[$key]) && ($t - $lk[$key]) < 3) { echo json_encode(array('status'=>'dup')); exit; }
        $lk[$key] = $t; dr_save($lock, $lk);
        $ts = isset($in['ts']) ? (string)$in['ts'] : '';
        if ($ts === '') { echo json_encode(array('status'=>'err','why'=>'ts')); exit; }
        $reg = dr_load($registry);
        foreach ($reg as $r) { if ((string)$r['ts'] === $ts) { echo json_encode(array('status'=>'dup')); exit; } }
        $reg[] = array('ts'=>$ts,'type'=>isset($in['type'])?(int)$in['type']:0,'excerpt'=>substr(trim(isset($in['excerpt'])?(string)$in['excerpt']:''),0,240),'contact'=>substr(trim(isset($in['contact'])?(string)$in['contact']:''),0,100),'lang'=>isset($in['lang'])?(string)$in['lang']:'id','version'=>substr(isset($in['version'])?(string)$in['version']:'',0,40),'registered'=>$t*1000);
        if (count($reg) > 400) $reg = array_slice($reg, -400);
        dr_save($registry, $reg);
        echo json_encode(array('status'=>'ok')); exit;
    }

    $tok = isset($in['token']) ? $in['token'] : '';
    if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err','why'=>'token')); exit; }

    if ($action === 'fbdelete' || $action === 'fbundelete') {
        $ts = isset($in['ts']) ? (string)$in['ts'] : '';
        $tombs = dr_load($tomb);
        if ($action === 'fbdelete') { if (!in_array($ts, $tombs, true)) $tombs[] = $ts; }
        else { $tombs = array_values(array_filter($tombs, function($x) use ($ts){ return $x !== $ts; })); }
        dr_save($tomb, $tombs);
        echo json_encode(array('status'=>'ok')); exit;
    }

    $all = dr_load($store);
    if ($action === 'delete') {
        $id = isset($in['id']) ? $in['id'] : '';
        $all = array_values(array_filter($all, function($e) use ($id){ return $e['id'] !== $id; }));
        dr_save($store, $all); echo json_encode(array('status'=>'ok')); exit;
    }

    $kind = isset($in['kind']) ? $in['kind'] : 'reply';
    if (!in_array($kind, array('reply','progress','update','announce'), true)) $kind = 'reply';
    $ticket = trim(isset($in['ticket']) ? (string)$in['ticket'] : '');
    if ($kind === 'announce') { $ticket = '*'; }
    elseif ($ticket === '' || $ticket === '*') { echo json_encode(array('status'=>'err','why'=>'ticket_wajib')); exit; }
    $e = array('id'=>uniqid('r',true),'ticket'=>$ticket,'kind'=>$kind,'status'=>isset($in['status'])?$in['status']:'open','title'=>substr(trim(isset($in['title'])?$in['title']:''),0,140),'body'=>substr(trim(isset($in['body'])?$in['body']:''),0,4000),'ts'=>time()*1000);
    if ($e['title'] === '' && $e['body'] === '') { echo json_encode(array('status'=>'err','why'=>'empty')); exit; }
    $all[] = $e;
    if (count($all) > 800) $all = array_slice($all, -800);
    dr_save($store, $all);
    echo json_encode(array('status'=>'ok','item'=>$e)); exit;
}
echo json_encode(array('status'=>'err'));
