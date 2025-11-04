<?php
session_start();
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

require_once 'connexion.php';

// Vérif utilisateur
if (!isset($_SESSION['user']['id'])) {
    echo json_encode(['success' => false, 'message' => 'Utilisateur non connecté']);
    exit;
}

// Récupère les champs form
$brand   = trim($_POST['brand'] ?? '');
$model   = trim($_POST['model'] ?? '');
$color   = trim($_POST['color'] ?? '');
$seats   = intval($_POST['nombrePlace'] ?? 0);
$plate   = trim($_POST['immatriculation'] ?? '');
$user_id = $_SESSION['user']['id'];

if (!$brand || !$model || !$color || !$seats || !$plate) {
    echo json_encode(['success' => false, 'message' => 'Champs manquants']);
    exit;
}

try {
    
$stmt = $pdo->prepare('
    INSERT INTO car (brand, model, color, nombrePlace, immatriculation, user_id)
    VALUES (:brand, :model, :color, :nombrePlace, :immatriculation, :user_id)
');
$stmt->execute([
    ':brand'          => $brand,
    ':model'          => $model,
    ':color'          => $color,
    ':nombrePlace'    => $seats,         
    ':immatriculation'=> $plate,         
    ':user_id'        => $user_id
]);
    echo json_encode(['success' => true]);
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Erreur SQL',
        'error'   => $e->getMessage()
    ]);
}
