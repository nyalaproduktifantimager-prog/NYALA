<?php
// devping_relay.php v2 — pintu ping same-origin dari aplikasi; meneruskan ke ntfy server-side.
// Perbaikan: validasi is_array() yang benar (v1 mengandung syntax error PHP).
header('Content-Type: application/json');
$method=isset($_SERVER['REQUEST_METHOD'])?$_SERVER['REQUEST_METHOD']:'';
if($method!=='POST'){echo json_encode(['status'=>'err']);exit;}
$raw=file_get_contents('php://input');
$in=json_decode($raw,true);
if(!is_array($in)||!isset($in['kind'])){echo json_encode(['status'=>'err']);exit;}
$kind=$in['kind'];
if(!in_array($kind,array('feedback','stats','test'),true)){echo json_encode(['status'=>'err']);exit;}
$ip=isset($_SERVER['REMOTE_ADDR'])?$_SERVER['REMOTE_ADDR']:'?';
$lockFile=__DIR__.'/.devping_lock.json';
$lock=json_decode((string)@file_get_contents($lockFile),true);
if(!is_array($lock))$lock=array();
$t=time();
$key=$ip.'|'.$kind;
if(isset($lock[$key])&&($t-$lock[$key])<10){echo json_encode(['status'=>'dup']);exit;}
$lock[$key]=$t;
@file_put_contents($lockFile,json_encode($lock));
@include_once __DIR__.'/devping_lib.php';
$ntfy=false;
if(function_exists('devping_notify')){
  $ex=isset($in['excerpt'])?substr((string)$in['excerpt'],0,300):'';
  $jenis=($kind==='test')?'stats':$kind;
  $ntfy=(bool)devping_notify($jenis,$ex);
}
echo json_encode(['status'=>'ok','ntfy'=>$ntfy]);
