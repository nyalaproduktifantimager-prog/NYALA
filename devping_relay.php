<?php
// devping_relay.php v3 - relay mandiri: terima ping same-origin, teruskan ke ntfy server-side.
// Ditaruh di ROOT repo agar ikut deploy.yml ke /nyala/ (folder /analytics-nyala tidak tersinkron).
header('Content-Type: application/json');
$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : '';
if ($method !== 'POST') { echo json_encode(array('status'=>'err')); exit; }
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in) || !isset($in['kind'])) { echo json_encode(array('status'=>'err')); exit; }
$kind = $in['kind'];
if (!in_array($kind, array('feedback','stats','test'), true)) { echo json_encode(array('status'=>'err')); exit; }

$topic = 'nyala-devping-mwf-7k2q9x';
$title = isset($in['title']) ? (string)$in['title'] : '[NYALA] ping';
$body  = isset($in['body'])  ? (string)$in['body']  : '';

// rate-limit sederhana: 1 ping per IP+jenis tiap 10 detik
$ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '?';
$lockFile = __DIR__ . '/.devping_lock.json';
$lock = json_decode((string)@file_get_contents($lockFile), true);
if (!is_array($lock)) $lock = array();
$t = time(); $key = $ip . '|' . $kind;
if (isset($lock[$key]) && ($t - $lock[$key]) < 10) { echo json_encode(array('status'=>'dup')); exit; }
$lock[$key] = $t;
@file_put_contents($lockFile, json_encode($lock));

$hdr = "Title: " . $title . "\r\nTags: inbox\r\nPriority: default\r\nContent-Type: text/plain\r\n";
$ok = false;
if (function_exists('curl_init')) {
    $ch = curl_init('https://ntfy.sh/' . $topic);
    curl_setopt_array($ch, array(
        CURLOPT_POST => 1,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => explode("\r\n", trim($hdr)),
        CURLOPT_TIMEOUT => 6,
        CURLOPT_RETURNTRANSFER => 1
    ));
    $res = @curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    @curl_close($ch);
    $ok = ($res !== false && $code >= 200 && $code < 300);
} else {
    $r = @file_get_contents('https://ntfy.sh/' . $topic, false,
        stream_context_create(array('http' => array(
            'method' => 'POST', 'header' => $hdr, 'content' => $body, 'timeout' => 6
        ))));
    $ok = ($r !== false);
}
echo json_encode(array('status'=>'ok', 'ntfy'=>$ok));
