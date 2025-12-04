<?php
session_set_cookie_params(['path'=>'/','secure'=>!empty($_SERVER['HTTPS']),'httponly'=>true,'samesite'=>'Lax']);
session_start();
$_SESSION = [];
if (ini_get('session.use_cookies')) {
  $p = session_get_cookie_params();
  setcookie(session_name(), '', time()-3600, $p['path'], $p['domain']??'', $p['secure'], $p['httponly']);
}
session_destroy();
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['success'=>true]);
