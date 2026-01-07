<?php
session_start();

// CORS
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');

// Preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/connexion.php';
require_once __DIR__ . '/function-user.php'; // doit fournir verifyuserLoginPassword($pdo, $email, $password)

// Récup input JSON
$inputRaw = file_get_contents('php://input');
$input = json_decode($inputRaw, true) ?? [];

$email    = isset($input['email']) ? trim($input['email']) : '';
$password = $input['password'] ?? '';

if ($email === '' || $password === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Champs email et mot de passe requis'
    ]);
    exit;
}

try {
    // Doit renvoyer soit false, soit un tableau user (id, email, username, password_hash …)
    $user = verifyuserLoginPassword($pdo, $email, $password);

    if (!$user) {
        // Identifiants invalides
        echo json_encode([
            'success' => false,
            'message' => 'Email ou mot de passe incorrect'
        ]);
        exit;
    }

    // OK : pose la session
    $_SESSION['user_id']  = (int)$user['id'];
    $_SESSION['email']    = $user['email'] ?? null;
    $_SESSION['username'] = $user['username'] ?? null;

    session_regenerate_id(true);
$_SESSION['user'] = [
  'id'       => (int)$user['id'],
  'username' => $user['username'] ?? null,
  'role'     => $user['role'] ?? 'user',
  'email'    => $user['email'] ?? null,
  'back_role'  => $user['back_role'] ?? 'none'
];
session_write_close(); // force l’écriture du fichier de session avant d’envoyer la réponse

    // (debug éventuel côté serveur)
    error_log("✅ Connexion réussie pour : " . ($_SESSION['email'] ?? 'inconnu'));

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
