<?php
// devping_lib.php v2 — kanal notifikasi developer. RAHASIA TOPIK HANYA DI SERVER.
function devping_topic(){ return 'nyala-devping-mwf-7k2q9x'; } // rotasi bila perlu
function devping_send($judul,$isi,$tags='inbox',$link=''){
  $topic=devping_topic();
  $hdr ="Title: $judul\r\nTags: $tags\r\nPriority: default\r\n";
  if($link)$hdr.="Actions: view, Buka, $link\r\n";
  $hdr.="Content-Type: text/plain\r\n";
  if(function_exists('curl_init')){
    $ch=curl_init("https://ntfy.sh/$topic");
    curl_setopt_array($ch,[CURLOPT_POST=>1,CURLOPT_POSTFIELDS=>$isi,
      CURLOPT_HTTPHEADER=>explode("\r\n",trim($hdr)),
      CURLOPT_TIMEOUT=>6,CURLOPT_RETURNTRANSFER=>1]);
    $res=@curl_exec($ch);
    $code=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
    @curl_close($ch);
    return ($res!==false&&$code>=200&&$code<300);
  }
  $r=@file_get_contents("https://ntfy.sh/$topic",false,
    stream_context_create(['http'=>['method'=>'POST','header'=>$hdr,'content'=>$isi,'timeout'=>6]]));
  return ($r!==false);
}
function devping_notify($jenis,$ringkasan=''){
  if($jenis==='feedback'){
    $link='https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php';
    return devping_send('[NYALA] Suara Kawan baru',
      ($ringkasan?$ringkasan."\n":"")."Buka: $link\n--\nserver ".date('c'),
      'speech,leftwards_writing_hand',$link);
  }
  $link='https://muslimahwfh.id/analytics-nyala/dashboard.php';
  return devping_send('[NYALA] Statistik anonim masuk',
    ($ringkasan?$ringkasan."\n":"")."Buka: $link\n--\nserver ".date('c'),
    'bar_chart',$link);
}
