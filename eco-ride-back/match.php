<?php
session_start();

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require_once __DIR__ . '/connexion.php';

$debug = isset($_GET['debug']);
$in = json_decode(file_get_contents('php://input'), true) ?? [];
$riderTripId  = isset($in['rider_trip_id'])  ? (int)$in['rider_trip_id']  : 0;
$driverTripId = isset($in['driver_trip_id']) ? (int)$in['driver_trip_id'] : 0;

if (!$riderTripId && !$driverTripId) {
  echo json_encode(['success'=>false,'message'=>'Fournis rider_trip_id OU driver_trip_id']); exit;
}

try {
  if ($riderTripId) {
    // 1) Trip rider open
    $stmt = $pdo->prepare("SELECT * FROM trip WHERE id=:id AND role='rider' AND status='open'");
    $stmt->execute([':id'=>$riderTripId]);
    $rider = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($debug && !$rider) {
      $diag = [];
      $stmt2 = $pdo->prepare("SELECT id, role, status, depart, arrivee, date_heure FROM trip WHERE id=:id");
      $stmt2->execute([':id'=>$riderTripId]);
      $diag['trip_by_id'] = $stmt2->fetch(PDO::FETCH_ASSOC);
      echo json_encode(['success'=>false,'message'=>'Rider trip introuvable ou non-open','diag'=>$diag]); exit;
    }
    if (!$rider) { echo json_encode(['success'=>false,'message'=>'Rider trip introuvable ou non-open']); exit; }

    // 2) Driver compatible (même départ/arrivée, même jour)
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE role='driver' AND status='open'
        AND depart = :depart
        AND arrivee = :arrivee
        AND DATE(date_heure) = DATE(:dh)
      ORDER BY ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) ASC
      LIMIT 1
    ");
    $stmt->execute([
      ':depart'  => $rider['depart'],
      ':arrivee' => $rider['arrivee'],
      ':dh'      => $rider['date_heure'],
    ]);
    $driver = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$driver) { echo json_encode(['success'=>true,'matched'=>false,'message'=>'Aucun driver compatible']); exit; }

  } else {
    // 1) Trip driver open
    $stmt = $pdo->prepare("SELECT * FROM trip WHERE id=:id AND role='driver' AND status='open'");
    $stmt->execute([':id'=>$driverTripId]);
    $driver = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($debug && !$driver) {
      $diag = [];
      $stmt2 = $pdo->prepare("SELECT id, role, status, depart, arrivee, date_heure FROM trip WHERE id=:id");
      $stmt2->execute([':id'=>$driverTripId]);
      $diag['trip_by_id'] = $stmt2->fetch(PDO::FETCH_ASSOC);
      echo json_encode(['success'=>false,'message'=>'Driver trip introuvable ou non-open','diag'=>$diag]); exit;
    }
    if (!$driver) { echo json_encode(['success'=>false,'message'=>'Driver trip introuvable ou non-open']); exit; }

    // 2) Rider compatible (même départ/arrivée, même jour)
    $stmt = $pdo->prepare("
      SELECT * FROM trip
      WHERE role='rider' AND status='open'
        AND depart = :depart
        AND arrivee = :arrivee
        AND DATE(date_heure) = DATE(:dh)
      ORDER BY ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) ASC
      LIMIT 1
    ");
    $stmt->execute([
      ':depart'  => $driver['depart'],
      ':arrivee' => $driver['arrivee'],
      ':dh'      => $driver['date_heure'],
    ]);
    $rider = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$rider) { echo json_encode(['success'=>true,'matched'=>false,'message'=>'Aucun rider compatible']); exit; }
  }

  // 3) Créer une référence unique lisible
  // ex: M250707-<rider_id>-<driver_id>-<rand>
  $matchRef = 'M' . date('ymdHis') . '-' . $rider['id'] . '-' . $driver['id'] . '-' . substr(bin2hex(random_bytes(2)), 0, 4);

  // 4) Transaction: créer reservation + mettre matched
  $pdo->beginTransaction();

  $stmt = $pdo->prepare("
    INSERT INTO reservation (trip_ref, rider_trip_id, driver_trip_id, status)
    VALUES (:ref, :r, :d, 'pending')
  ");
  $stmt->execute([
    ':ref' => $matchRef,
    ':r'   => $rider['id'],
    ':d'   => $driver['id'],
  ]);
  $resId = $pdo->lastInsertId();

  $stmt = $pdo->prepare("UPDATE trip SET status='matched', matched_with=:other WHERE id=:id");
  $stmt->execute([':other'=>$driver['id'], ':id'=>$rider['id']]);
  $stmt->execute([':other'=>$rider['id'],  ':id'=>$driver['id']]);

  $pdo->commit();

  echo json_encode([
    'success'         => true,
    'matched'         => true,
    'reservation_id'  => $resId,
    'trip_ref'        => $matchRef,
    'rider_trip_id'   => $rider['id'],
    'driver_trip_id'  => $driver['id'],
  ]);

} catch (Throwable $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  http_response_code(500);
  echo json_encode(['success'=>false,'message'=>'Erreur match','error'=>$e->getMessage()]);
}
