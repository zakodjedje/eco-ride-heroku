<?php
session_start();

/* =======================
   CORS (local + Heroku)
   ======================= */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

// Origines autorisées en local
$allowedOrigins = [
  'http://localhost:8001',
  'http://127.0.0.1:8001',
];

// Origine front en prod (Heroku)
$frontOrigin = getenv('FRONT_ORIGIN'); // ex: https://ton-app.herokuapp.com
if ($frontOrigin) {
  $allowedOrigins[] = $frontOrigin;
}

// Si l'origin est dans la whitelist → on l'autorise
if ($origin && in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

/* =======================
   Sécurité session
   ======================= */
if (!isset($_SESSION["user"]["id"])) {
  http_response_code(401);
  echo json_encode(['success' => false, 'message' => 'Non connecté']);
  exit;
}

require_once __DIR__ . '/connexion.php';

$myUserId = (int)$_SESSION["user"]["id"];

/* =======================
   Lecture input (JSON ou FormData)
   ======================= */
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in) || empty($in)) {
  $in = $_POST ?? [];
}

$riderTripId  = isset($in['rider_trip_id'])  ? (int)$in['rider_trip_id']  : 0;
$driverTripId = isset($in['driver_trip_id']) ? (int)$in['driver_trip_id'] : 0;

if (!$riderTripId && !$driverTripId) {
  http_response_code(400);
  echo json_encode(['success'=>false,'message'=>'Fournis rider_trip_id OU driver_trip_id']);
  exit;
}

try {

  // ==== 1) Charger MON trip open (sécurisé: user_id = session) ====
  if ($riderTripId) {
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE id=:id AND user_id=:uid
        AND role='rider'
        AND status='open'
        AND matched_with IS NULL
      LIMIT 1
    ");
    $stmt->execute([':id'=>$riderTripId, ':uid'=>$myUserId]);
    $rider = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$rider) {
      http_response_code(404);
      echo json_encode(['success'=>false,'message'=>'Ton trajet rider est introuvable / déjà matché / pas open']);
      exit;
    }

    // ==== 2) Chercher driver compatible ====
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE role='driver' AND status='open'
        AND matched_with IS NULL
        AND user_id <> :uid
        AND depart = :depart
        AND arrivee = :arrivee
        AND DATE(date_heure) = DATE(:dh)
        AND ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) <= 60
      ORDER BY ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) ASC
      LIMIT 1
    ");
    $stmt->execute([
      ':depart'  => $rider['depart'],
      ':arrivee' => $rider['arrivee'],
      ':dh'      => $rider['date_heure'],
      ':uid'     => $myUserId,
    ]);
    $driver = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$driver) {
      echo json_encode(['success'=>true,'matched'=>false,'message'=>'Aucun driver compatible']);
      exit;
    }

  } else {
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE id=:id AND user_id=:uid
        AND role='driver'
        AND status='open'
        AND matched_with IS NULL
      LIMIT 1
    ");
    $stmt->execute([':id'=>$driverTripId, ':uid'=>$myUserId]);
    $driver = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$driver) {
      http_response_code(404);
      echo json_encode(['success'=>false,'message'=>'Ton trajet driver est introuvable / déjà matché / pas open']);
      exit;
    }

    // ==== 2) Chercher rider compatible ====
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE role='rider' AND status='open'
        AND matched_with IS NULL
        AND user_id <> :uid
        AND depart = :depart
        AND arrivee = :arrivee
        AND DATE(date_heure) = DATE(:dh)
        AND ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) <= 60
      ORDER BY ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) ASC
      LIMIT 1
    ");
    $stmt->execute([
      ':depart'  => $driver['depart'],
      ':arrivee' => $driver['arrivee'],
      ':dh'      => $driver['date_heure'],
      ':uid'     => $myUserId,
    ]);
    $rider = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$rider) {
      echo json_encode(['success'=>true,'matched'=>false,'message'=>'Aucun rider compatible']);
      exit;
    }
  }

  // ==== 3) trip_ref court (<= 40) ====
  $matchRef = 'M' . date('ymdHis')
    . '-' . base_convert((string)$rider['id'], 10, 36)
    . '-' . base_convert((string)$driver['id'], 10, 36)
    . '-' . substr(bin2hex(random_bytes(2)), 0, 4);

  // ==== 4) Transaction : reservation + update des 2 trips ====
  $pdo->beginTransaction();

  $ins = $pdo->prepare("
    INSERT INTO reservation (trip_ref, rider_trip_id, driver_trip_id, status)
    VALUES (:ref, :r, :d, 'pending')
  ");
  $ins->execute([
    ':ref' => $matchRef,
    ':r'   => (int)$rider['id'],
    ':d'   => (int)$driver['id'],
  ]);
  $resId = (int)$pdo->lastInsertId();

  $up = $pdo->prepare("
    UPDATE trip
    SET status='matched', matched_with=:other
    WHERE id=:id AND status='open' AND matched_with IS NULL
  ");

  $up->execute([':other'=>(int)$driver['id'], ':id'=>(int)$rider['id']]);
  if ($up->rowCount() !== 1) { throw new Exception("Rider déjà matché"); }

  $up->execute([':other'=>(int)$rider['id'],  ':id'=>(int)$driver['id']]);
  if ($up->rowCount() !== 1) { throw new Exception("Driver déjà matché"); }

  $pdo->commit();

  echo json_encode([
    'success'         => true,
    'matched'         => true,
    'message'         => 'Match ✅ Réservation créée',
    'reservation_id'  => $resId,
    'trip_ref'        => $matchRef,
    'rider_trip_id'   => (int)$rider['id'],
    'driver_trip_id'  => (int)$driver['id'],
  ]);

} catch (Throwable $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  http_response_code(500);
  echo json_encode([
    'success'=>false,
    'message'=>'Erreur match',
    'error'=>$e->getMessage()
  ]);
}
