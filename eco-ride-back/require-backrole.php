<?php
// require-backrole.php — garde générique pour pages/API back-office
header('Content-Type: application/json; charset=utf-8');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin === 'http://localhost:8001') {
  header("Access-Control-Allow-Origin: $origin");
  header("Vary: Origin");
}
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

ini_set('session.cookie_samesite','Lax');
ini_set('session.cookie_httponly','1');
ini_set('session.cookie_secure','0');

session_start();

$u = $_SESSION['user'] ?? null;
$current = $u['back_role'] ?? 'none';
$allowed = $ALLOWED_BACK_ROLES ?? []; // sera défini dans l'endpoint qui inclut ce fichier

// règle : admin a accès à tout
$ok = ($current === 'admin') || in_array($current, $allowed, true);

if (!$u || !$ok) {
  http_response_code(403);
  echo json_encode(['ok'=>false,'error'=>'forbidden']);
  exit;
}
