<?php
// 1) Détecter HTTPS (important sur Heroku)
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
  || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

// 2) CORS (Local + Heroku)
$scheme = $https ? 'https' : 'http';
$serverOrigin = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');

$allowedOrigins = [
  'http://localhost:8001',
  $serverOrigin, // même origin que ton app Heroku
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header("Access-Control-Allow-Credentials: true");
  header("Access-Control-Allow-Headers: Content-Type");
  header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
}

header("Content-Type: application/json; charset=utf-8");

// Preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

// 3) Cookie de session (avant session_start)
session_set_cookie_params([
  'path' => '/',        // IMPORTANT : cookie valable pour /eco-ride et /eco-ride-back
  'httponly' => true,
  'secure' => $https,
  'samesite' => 'Lax',
]);

session_start();

// 4) Réponse
if (isset($_SESSION['user'])) {
  echo json_encode([
    "connected" => true,
    "user" => [
      "id" => $_SESSION['user']['id'],
      "username" => $_SESSION['user']['username'],
      "role" => $_SESSION['user']['role'],
      "back_role" => $_SESSION['user']['back_role'] ?? 'none'
    ]
  ]);
} else {
  // Option: 401 pour être plus clair côté front
  http_response_code(401);
  echo json_encode(["connected" => false]);
}
