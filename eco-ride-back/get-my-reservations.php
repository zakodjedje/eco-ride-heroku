<?php
session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Credentials: true');

// CORS local + Heroku
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$frontOrigin = getenv('FRONT_ORIGIN');
if ($origin === 'http://localhost:8001' || ($frontOrigin && $origin === $frontOrigin)) {
  header("Access-Control-Allow-Origin: $origin");
}

require_once __DIR__.'/connexion.php';

$userId = $_SESSION['user_id'] ?? ($_SESSION['user']['id'] ?? null);
if (!$userId) {
  echo json_encode(['success'=>false,'notConnected'=>true]);
  exit;
}

$sql = "
  SELECT 
    r.id AS reservation_id,
    r.trip_ref,
    r.status AS status,
    r.created_at,

    tr.id AS rider_trip_id,
    tr.user_id AS rider_user_id,
    tr.depart AS rider_depart,
    tr.arrivee AS rider_arrivee,
    tr.date_heure AS rider_date,

    td.id AS driver_trip_id,
    td.user_id AS driver_user_id,
    td.depart AS driver_depart,
    td.arrivee AS driver_arrivee,
    td.date_heure AS driver_date,
    td.prix AS driver_prix

  FROM reservation r
  JOIN trip tr ON tr.id = r.rider_trip_id
  JOIN trip td ON td.id = r.driver_trip_id
  WHERE tr.user_id = :uid OR td.user_id = :uid
  ORDER BY r.id DESC
";

$stmt = $pdo->prepare($sql);
$stmt->execute([':uid'=>(int)$userId]);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

// champ pratique pour le front
$userId = (int)$userId;
foreach ($rows as &$row) {
  $row["is_driver"] = ((int)$row["driver_user_id"] === $userId);
}

echo json_encode(['success'=>true, 'items'=>$rows]);

