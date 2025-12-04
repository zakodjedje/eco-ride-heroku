<?php
session_set_cookie_params(['path'=>'/','secure'=>!empty($_SERVER['HTTPS']),'httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!empty($_SESSION['user'])) {
  echo json_encode(['connected'=>true,'user'=>$_SESSION['user']]);
} else {
  echo json_encode(['connected'=>false]);
}
