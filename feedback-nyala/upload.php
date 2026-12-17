<?php
header('Content-Type: application/json; charset=utf-8');
header('Vary: Origin');
$allowed = array('https://muslimahwfh.id', 'https://mager-prog.github.io', 'https://nyalaproduktifantimager-prog.github.io');
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if (in_array($origin, $allowed, true)) header('Access-Control-Allow-Origin: ' . $origin);
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Max-Age: 86400');
$m = $_SERVER['REQUEST_METHOD'];
if ($m === 'OPTIONS') { http_response_code(204); exit; }
if ($m !== 'POST') { http_response_code(405); echo json_encode(array('error'=>'method_not_allowed')); exit; }
$raw = file_get_contents('php://input');
if (strlen($raw) > 8192) { http_response_code(413); echo json_encode(array('error'=>'too_large')); exit; }
$in = json_decode($raw, true);
if (!is_array($in)) { http_response_code(400); echo json_encode(array('error'=>'invalid')); exit; }
$type = isset($in['type']) ? (int)$in['type'] : 0;
if ($type < 0 || $type > 3) $type = 0;
$msg = isset($in['message']) ? trim((string)$in['message']) : '';
if ($msg === '') { http_response_code(400); echo json_encode(array('error'=>'empty_message')); exit; }
$msg = mb_substr($msg, 0, 1000);
$contact = isset($in['contact']) ? trim((string)$in['contact']) : '';
$contact = mb_substr($contact, 0, 100);
$lang = (isset($in['lang']) && $in['lang'] === 'en') ? 'en' : 'id';
$ver = substr(preg_replace('/[^0-9a-z.\-]/i', '', (string)(isset($in['version'])?$in['version']:'')), 0, 20);
$ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
$iph = substr(hash('sha256', $ip . 'nyala-fb-salt'), 0, 10);
$dir = __DIR__ . '/inbox/';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
$today = date('Ymd');
$cnt = 0;
foreach (glob($dir . $iph . '_' . $today . '_*.json') as $f) $cnt++;
if ($cnt >= 6) { http_response_code(429); echo json_encode(array('error'=>'rate_limited')); exit; }
$payload = array('type'=>$type,'message'=>$msg,'contact'=>$contact,'lang'=>$lang,'version'=>$ver,'origin'=>$origin,'ts'=>time());
$file = $dir . $iph . '_' . $today . '_' . bin2hex(random_bytes(4)) . '.json';
if (@file_put_contents($file, json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX) === false) {
  http_response_code(500);
  echo json_encode(array('error'=>'write_failed'));
  exit;
}
@include_once dirname(__DIR__).'/devping_lib.php';
if(function_exists('devping_notify')) devping_notify('feedback');
echo json_encode(array('status'=>'ok'));
