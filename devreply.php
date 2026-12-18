<?php
// devreply.php - kanal balasan & siaran developer -> user.
// Data disimpan di /analytics-nyala/ (di luar folder yang disinkron deploy) agar tidak hilang saat deploy.
header('Content-Type: application/json');
define('DEV_TOKEN', 'nyala-dev-2026-ganti-ini'); // GANTI dengan rahasia pribadimu
$store = __DIR__ . '/../analytics-nyala/devreply-store.json';
if (!is_writable(dirname($store))) $store = __DIR__ . '/devreply-store.json';
function dr_load($f){ $j = json_decode((string)@file_get_contents($f), true); return is_array($j) ? $j : array(); }
function dr_save($f, $a){ @file_put_contents($f, json_encode($a)); }
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';
if ($method === 'GET') {
    $action = isset($_GET['action']) ? $_GET['action'] : 'pull';
    $all = dr_load($store);
    if ($action === 'adminlist') {
        $tok = isset($_GET['token']) ? $_GET['token'] : '';
        if ($tok !== DEV_TOKEN) { echo json_encode(array('status'=>'err')); exit; }
        echo json_encode(array('status'=>'ok','items'=>array_values($all))); exit;
    }
    $tickets = isset($_GET['tickets']) ? explode(',', $_GET['tickets']) : array();
    $since = isset($_GET['since']) ? (int)$_GET['since'] : 0;
    $out = array();
    foreach ($all as $e) {
        $t = isset($e['ticket']) ? $e['ticket'] : '';
        if ($t !== '*' && !in_array($t, $tickets, true)) continue;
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
    $ticket = trim(isset($in['ticket']) ? $in['ticket'] : '');
    if ($ticket === '') $ticket = '*';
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
    if (count($all) > 500) $all = array_slice($all, -500);
    dr_save($store, $all);
    echo json_encode(array('status'=>'ok','item'=>$e)); exit;
}
echo json_encode(array('status'=>'err'));
