<?php
// devping_relay.php — pintu masuk ping dari aplikasi NYALA (same-origin, tanpa CORS),
// diteruskan ke ntfy SECARA SERVER-SIDE. User tidak pernah menyentuh ntfy langsung.
header('Content-Type: application/json');
if(($_SERVER['REQUEST_METHOD']??'')!=='POST'){echo json_encode(['status'=>'err']);exit;}
$in=json_decode(file_get_contents('php://input'),true);
if(!$is_array=$in||!isset($in['kind'])){echo json_encode(['status'=>'err']);exit;}
$kind=$in['kind'];
if(!in_array($kind,['feedback','stats','test'],true)){echo json_encode(['status'=>'err']);exit;}
// rate-limit sederhana: 1 ping per IP+jenis tiap 10 detik (cegah spam/ganda)
$ip=$_SERVER['REMOTE_ADDR']??'?';
$lockFile=__DIR__.'/.devping_lock.json';
$lock=@json_decode(@file_get_contents($lockFile),true);if(!is_array($lock))$lock=[];
$t=time();$key=$ip.'|'.$kind;
if(isset($lock[$key])&&$t-$lock[$key]<10){echo json_encode(['status'=>'dup']);exit;}
$lock[$key]=$t;@file_put_contents($lockFile,json_encode($lock));
@include_once __DIR__.'/devping_lib.php';
$ntfy=false;
if(function_exists('devping_notify')){
  $ex=isset($in['excerpt'])?substr((string)$in['excerpt'],0,300):'';
  $ntfy=(bool)devping_notify($kind==='test'?'stats':$kind,$ex);
}
echo json_encode(['status'=>'ok','ntfy'=>$ntfy]);
