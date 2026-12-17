<?php
// devping_lib.php — panggil devping_notify() tepat setelah penyimpanan berhasil.
function devping_notify($jenis, $ringkasan=''){
  $topic='nyala-devping-mwf-7k2q9x';
  $judul=($jenis==='feedback')?'[NYALA] Suara Kawan baru':'[NYALA] Statistik anonim masuk';
  $link =($jenis==='feedback')?'https://muslimahwfh.id/analytics-nyala/feedback-nyala/view.php'
                               :'https://muslimahwfh.id/analytics-nyala/dashboard.php';
  $isi ="$judul\n$ringkasan\nBuka: $link\n--\nserver ".date('c');
  $hdr ="Title: $judul\r\nTags: inbox\r\nActions: view, Buka, $link\r\nContent-Type: text/plain\r\n";
  if(function_exists('curl_init')){
    $ch=curl_init("https://ntfy.sh/$topic");
    curl_setopt_array($ch,[CURLOPT_POST=>1,CURLOPT_POSTFIELDS=>$isi,
      CURLOPT_HTTPHEADER=>explode("\r\n",trim($hdr)),CURLOPT_TIMEOUT=>5,CURLOPT_RETURNTRANSFER=>1]);
    @curl_exec($ch);@curl_close($ch);
  }else{
    @file_get_contents("https://ntfy.sh/$topic",false,
      stream_context_create(['http'=>['method'=>'POST','header'=>$hdr,'content'=>$isi,'timeout'=>5]]));
  }
}
