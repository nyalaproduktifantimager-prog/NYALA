<?php
// devreply.php v2 - balasan HANYA ke perangkat pengirim pesan (ticket = ts pesan).
// Siaran ke semua user DIHAPUS: ticket '*' ditolak server, pull hanya mencocokkan ticket milik peminta.
// Data disimpan di /analytics-nyala/ (di luar folder sinkron deploy) agar tahan deploy.
header('Content-Type: application/json');
define('DEV_TOKEN', 'nyala-dev-2026-ganti-ini'); // samakan dengan token di konsol admin
$store = __DIR__ . '/../analytics-nyala/devreply-store.json';
if (!is_writable(dirname($store))) $store = __DIR__ . '/devreply-store.json';
$fbdir = __DIR__ . '/../analytics-nyala/feedback-nyala';

function dr_load($f){ $j = json_decode((string)@file_get_contents($f), true); return is_array($j) ? $j : array(); }
function dr_save($f, $a){ @file_put_contents($f, json_encode($a)); }
function dr_push_rows(&$out, $node){
    if (!is_array($node)) return;
    if (isset($node['ts']) && (isset($node['message']) || isset($node['msg']))) { $out[] = $node; return; }
    foreach ($node as $v) { if (is_array($v)) dr_push_rows($out, $v); }
}
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';

if ($method === 'GET') {
    $action = isset($_GET['action']) ? $_GET['action'] : 'pull';
    $all = dr_load($store);

    if ($action === 'adminlist') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err')); exit; }
        echo json_encode(array('status'=>'ok','items'=>array_values($all))); exit;
    }

    if ($action === 'feedbacks') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err')); exit; }
        $rows = array();
        if (is_dir($fbdir)) {
            $files = glob($fbdir . '/*.json');
            if (is_array($files)) {
                foreach ($files as $f) {
                    if (basename($f) === 'devreply-store.json') continue;
                    $j = json_decode((string)@file_get_contents($f), true);
                    dr_push_rows($rows, $j);
                }
            }
        }
        usort($rows, function($a, $b){ return ((int)$b['ts']) - ((int)$a['ts']); });
        $rows = array_slice($rows, 0, 120);
        echo json_encode(array('status'=>'ok','items'=>$rows)); exit;
    }

    // pull: hanya ticket milik peminta; tidak ada wildcard
    $tickets = isset($_GET['tickets']) ? array_filter(explode(',', $_GET['tickets']), 'strlen') : array();
    if (!$tickets) { echo json_encode(array('status'=>'ok','items'=>array())); exit; }
    $since = isset($_GET['since']) ? (int)$_GET['since'] : 0;
    $out = array();
    foreach ($all as $e) {
        $t = isset($e['ticket']) ? (string)$e['ticket'] : '';
        if ($t === '*' || $t === '') continue;
        if (!in_array($t, $tickets, true)) continue;
        if ((int)$e['ts'] <= $since) continue;
        $out[] = $e;
    }
    echo json_encode(array('status'=>'ok','items'=>$out)); exit;
}

if ($method === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true);
    if (!is_array($in)) { echo json_encode(array('status'=>'err')); exit; }
    $tok = isset($in['token']) ? $in['token'] : '';
    if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err','why'=>'token')); exit; }
    $action = isset($in['action']) ? $in['action'] : 'push';
    $all = dr_load($store);

    if ($action === 'delete') {
        $id = isset($in['id']) ? $in['id'] : '';
        $all = array_values(array_filter($all, function($e) use ($id){ return $e['id'] !== $id; }));
        dr_save($store, $all); echo json_encode(array('status'=>'ok')); exit;
    }

    $ticket = trim(isset($in['ticket']) ? (string)$in['ticket'] : '');
    if ($ticket === '' || $ticket === '*') { echo json_encode(array('status'=>'err','why'=>'ticket_wajib')); exit; }
    $kind = isset($in['kind']) ? $in['kind'] : 'reply';
    if (!in_array($kind, array('reply','progress','update'), true)) $kind = 'reply';
    $e = array(
        'id' => uniqid('r', true),
        'ticket' => $ticket,
        'kind' => $kind,
        'status' => isset($in['status']) ? $in['status'] : 'open',
        'title' => substr(trim(isset($in['title']) ? $in['title'] : ''), 0, 140),
        'body' => substr(trim(isset($in['body']) ? $in['body'] : ''), 0, 4000),
        'ts' => time() * 1000
    );
    if ($e['title'] === '' && $e['body'] === '') { echo json_encode(array('status'=>'err','why'=>'empty')); exit; }
    $all[] = $e;
    if (count($all) > 800) $all = array_slice($all, -800);
    dr_save($store, $all);
    echo json_encode(array('status'=>'ok','item'=>$e)); exit;
}
echo json_encode(array('status'=>'err'));
