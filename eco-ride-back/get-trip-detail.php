<?php
// EcorideApp/eco-ride-back/get-trip-detail.php
session_start();
header("Content-Type: application/json; charset=utf-8");

// CORS (local + prod Heroku)
if (!empty($_SERVER['HTTP_ORIGIN'])) {
  header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
  header("Vary: Origin");
}
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Paramètres
$tripId = isset($_GET['trip_id']) ? (int)$_GET['trip_id'] : 0;
if ($tripId <= 0) {
  echo json_encode(['ok' => false, 'error' => 'trip_id invalide']); exit;
}

// TODO: branchement DB réel (voir bloc commenté plus bas).
// --- MOCK pour tester tout de suite ---
$trip = [
  'id'             => $tripId,
  'depart'         => 'Paris',
  'arrivee'        => 'Lille',
  'depart_at'      => '2025-12-10 08:30:00',
  'price_eur'      => 14,
  'driver_username'=> 'alice',
  'driver_note'    => 9,
];
echo json_encode(['ok' => true, 'trip' => $trip]);
exit;

/*
//// Exemple squelette si tu veux brancher MySQL (adapte noms de tables/champs)
require_once __DIR__ . '/connexion.php';

try {
  $sql = "SELECT t.id, t.depart, t.arrivee, t.depart_at, t.price_eur,
                 u.username AS driver_username, u.note AS driver_note
          FROM trips t
          LEFT JOIN users u ON u.id = t.driver_id
          WHERE t.id = :id
          LIMIT 1";
  $st = $pdo->prepare($sql);
  $st->execute([':id' => $tripId]);
  $trip = $st->fetch(PDO::FETCH_ASSOC);

  if (!$trip) { echo json_encode(['ok'=>false,'error'=>'Trajet introuvable']); exit; }

  echo json_encode(['ok'=>true, 'trip'=>$trip]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'Erreur serveur: '.$e->getMessage()]);
}
*/
