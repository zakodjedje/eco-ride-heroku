<?php
// 1) Détecter HTTPS (important sur Heroku)
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
  || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');

// 2) CORS (Local + Heroku)
// - On autorise localhost:8001 (ton front local)
// - + on autorise le "même origin" que le serveur (Heroku / domaine)
$scheme = $https ? 'https' : 'http';
$serverOrigin = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');

$allowedOrigins = [
  'http://localhost:8001',
  $serverOrigin,
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header('Access-Control-Allow-Credentials: true');
  header('Access-Control-Allow-Headers: Content-Type');
  header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
}

// JSON
header('Content-Type: application/json; charset=utf-8');

// Preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

// 3) Cookie de session (avant session_start)
session_set_cookie_params([
  'path' => '/',        // IMPORTANT : valable pour /eco-ride et /eco-ride-back
  'httponly' => true,
  'secure' => $https,   // true sur Heroku, false en local
  'samesite' => 'Lax',
]);

session_start();

require_once __DIR__ . '/connexion.php';
require_once __DIR__ . '/function-user.php';

// Récup input JSON
$inputRaw = file_get_contents('php://input');
$input = json_decode($inputRaw, true) ?? [];

$email    = isset($input['email']) ? trim($input['email']) : '';
$password = $input['password'] ?? '';

if ($email === '' || $password === '') {
  http_response_code(400);
  echo json_encode(['success' => false, 'message' => 'Champs email et mot de passe requis']);
  exit;
}

try {
  $user = verifyuserLoginPassword($pdo, $email, $password);

  if (!$user) {
    echo json_encode(['success' => false, 'message' => 'Email ou mot de passe incorrect']);
    exit;
  }

  // Regénérer l'id de session après login (recommandé)
  session_regenerate_id(true);

  // Stocker UN seul bloc user (simple)
  $_SESSION['user'] = [
    'id'        => (int)$user['id'],
    'username'  => $user['username'] ?? null,
    'role'      => $user['role'] ?? 'user',
    'email'     => $user['email'] ?? null,
    'back_role' => $user['back_role'] ?? 'none',
  ];

  session_write_close();

  echo json_encode([
    'success' => true,
    'message' => 'Connexion réussie',
    'user' => [
      'id'       => (int)$user['id'],
      'email'    => $user['email'] ?? null,
      'username' => $user['username'] ?? null
    ]
  ]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode([
    'success' => false,
    'message' => 'Erreur serveur',
    'error'   => $e->getMessage()
  ]);
}
