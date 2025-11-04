<?php
session_start();

// --- CORS + JSON ---
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// --- Session requise ---
$sessionUserId = $_SESSION['user_id'] ?? ($_SESSION['user']['id'] ?? null);
if (!$sessionUserId) {
  echo json_encode([
    'success'      => false,
    'notConnected' => true,
    'redirect'     => 'http://localhost:8001/signin'
  ]);
  exit;
}
$userId = (int)$sessionUserId;

// --- Connexion DB ---
require_once __DIR__ . '/connexion.php';
if (!isset($pdo) || !($pdo instanceof PDO)) {
  http_response_code(500);
  echo json_encode(['success'=>false,'message'=>'Connexion DB indisponible']);
  exit;
}

// --- Récup FormData ---
$depart     = trim($_POST['depart']      ?? '');
$arrivee    = trim($_POST['arrivee']     ?? '');
$dateHeure  = $_POST['date-heure']       ?? '';
$role       = $_POST['role']             ?? 'rider'; // par défaut rider
$carId      = isset($_POST['vehicle_id']) ? (int)$_POST['vehicle_id']
            : (isset($_POST['car_id']) ? (int)$_POST['car_id'] : 0);
$seats      = isset($_POST['seats']) ? (int)$_POST['seats'] : null;
$desired    = $_POST['desired_time'] ?? null;

// --- Prix : jamais NULL ---
// - rider : pas de prix -> 0.00
// - driver : si non fourni -> 0.00 (tu peux le rendre obligatoire si tu veux)
if ($role === 'rider') {
  $prix = 0.00;
} else {
  $prix = (isset($_POST['prix']) && $_POST['prix'] !== '') ? (float)$_POST['prix'] : 0.00;
}

// --- Validations minimales ---
if ($depart === '' || $arrivee === '' || $dateHeure === '') {
  echo json_encode(['success'=>false,'message'=>'Champs manquants']);
  exit;
}
if ($role === 'driver' && $carId <= 0) {
  echo json_encode(['success'=>false,'message'=>'Le chauffeur doit sélectionner une voiture']);
  exit;
}

// --- Normalisations ---
// car_id : NULL pour rider
$carIdToSave = ($role === 'driver' && $carId > 0) ? $carId : null;
// seats / desired_time : optionnels
$seatsToSave   = $seats ?: null;
$desiredToSave = $desired ?: null;

try {
  $stmt = $pdo->prepare("
    INSERT INTO trip (depart, arrivee, date_heure, prix, car_id, user_id, role, seats, desired_time, status)
    VALUES (:depart, :arrivee, :date_heure, :prix, :car_id, :user_id, :role, :seats, :desired, 'open')
  ");
  $stmt->execute([
    ':depart'     => $depart,
    ':arrivee'    => $arrivee,
    ':date_heure' => $dateHeure,
    ':prix'       => $prix,            // 🔒 jamais NULL
    ':car_id'     => $carIdToSave,     // NULL si rider
    ':user_id'    => $userId,
    ':role'       => $role,
    ':seats'      => $seatsToSave,
    ':desired'    => $desiredToSave,
  ]);

  echo json_encode(['success'=>true, 'trip_id'=>$pdo->lastInsertId()]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['success'=>false,'message'=>'Erreur DB','error'=>$e->getMessage()]);
}
