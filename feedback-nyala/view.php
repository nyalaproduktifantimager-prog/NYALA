<?php
session_start();
$PASS = 'Ny4l4_D3v_2026!Bluebablux';
if (isset($_POST['pw'])) { if (hash_equals($PASS, $_POST['pw'])) $_SESSION['nyala_fb'] = 1; else $err = 1; }
if (!empty($_GET['logout'])) { unset($_SESSION['nyala_fb']); }
if (empty($_SESSION['nyala_fb'])) {
  echo '<!DOCTYPE html><meta charset="utf-8"><title>NYALA Feedback Login</title><body style="font-family:sans-serif;background:#171314;color:#f2e4e6;display:flex;align-items:center;justify-content:center;min-height:100vh"><form method="post" style="background:#1e181a;padding:24px;border-radius:16px;border:1px solid rgba(212,165,165,.3)"><b>🔒 Inbox NYALA</b>'.(isset($err)?'<p style="color:#e57373">Password salah.</p>':'').'<p><input type="password" name="pw" placeholder="Password" style="padding:10px;border-radius:10px;border:1px solid #555;background:#111;color:#fff"></p><button style="padding:10px 18px;border-radius:10px;border:none;background:#b76e79;color:#fff;font-weight:700;cursor:pointer">Masuk</button></form></body>';
  exit;
}
$dir = __DIR__ . '/inbox/';
if (!empty($_GET['del'])) { $f = basename($_GET['del']); if (file_exists($dir.$f) && substr($f,-5)==='.json') @unlink($dir.$f); }
$files = glob($dir . '*.json');
usort($files, function($a,$b){ return filemtime($b)-filemtime($a); });
$TYPES = array('💡 Masukan','❓ Pertanyaan','🐞 Bug','🤍 Apresiasi');
echo '<!DOCTYPE html><meta charset="utf-8"><title>NYALA Feedback Inbox</title><body style="font-family:sans-serif;background:#171314;color:#f2e4e6;padding:20px">';
echo '<h2>🌹 NYALA Feedback <small>('.count($files).')</small></h2><p><a style="color:#e5c786" href="?logout=1">Logout</a></p>';
if (!$files) echo '<p>Belum ada pesan.</p>';
foreach ($files as $f) {
  $d = json_decode(file_get_contents($f), true);
  if (!is_array($d)) continue;
  $t = isset($TYPES[$d['type']]) ? $TYPES[$d['type']] : '?';
  $when = date('Y-m-d H:i', (int)($d['ts']/1000));
  echo '<div style="background:#1e181a;border:1px solid rgba(212,165,165,.25);border-radius:12px;padding:14px;margin-bottom:10px">';
  echo '<b>'.$t.'</b> · '.htmlspecialchars($d['lang']).' · '.htmlspecialchars($when).'<br>';
  echo '<div style="margin:8px 0;white-space:pre-wrap">'.htmlspecialchars($d['message']).'</div>';
  echo '<small style="color:#c9aeb2">kontak: '.($d['contact']?htmlspecialchars($d['contact']):'(anonim)').' · v'.htmlspecialchars($d['version']).'</small> ';
  echo '<a style="color:#e57373;font-size:.8em" href="?del='.urlencode(basename($f)).'" onclick="return confirm(\'Hapus pesan ini?\')">hapus</a>';
  echo '</div>';
}
echo '</body>';
