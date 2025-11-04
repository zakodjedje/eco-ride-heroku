<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require_once __DIR__.'/connexion.php';

$userId = $_SESSION['user_id'] ?? ($_SESSION['user']['id'] ?? null);
if (!$userId) { echo json_encode(['success'=>false,'notConnected'=>true]); exit; }

$in = json_decode(file_get_contents('php://input'), true) ?? [];
$resId = (int)($in['reservation_id'] ?? 0);
if (!$resId) { echo json_encode(['success'=>false,'message'=>'reservation_id manquant']); exit; }

$sql = "
  SELECT r.*, tr.user_id AS rider_uid, td.user_id AS driver_uid,
         tr.id AS rider_trip_id, td.id AS driver_trip_id
  FROM reservation r
  JOIN trip tr ON tr.id = r.rider_trip_id
  JOIN trip td ON td.id = r.driver_trip_id
  WHERE r.id = :id
";
$stmt = $pdo->prepare($sql);
$stmt->execute([':id'=>$resId]);
$res = $stmt->fetch(PDO::FETCH_ASSOC);
if (!$res) { echo json_encode(['success'=>false,'message'=>'Réservation introuvable']); exit; }

if (!in_array($userId, [$res['rider_uid'], $res['driver_uid']])) {
  http_response_code(403);
  echo json_encode(['success'=>false,'message'=>'Accès interdit']); exit;
}

try {
  $pdo->beginTransaction();

  $pdo->prepare("UPDATE reservation SET status='completed' WHERE id=:id")
      ->execute([':id'=>$resId]);

  // selon ta version de PDO/MySQL, remplace par 2 updates si IN pose souci
  $pdo->prepare("UPDATE trip SET status='completed' WHERE id IN (:r,:d)")
      ->execute([':r'=>$res['rider_trip_id'], ':d'=>$res['driver_trip_id']]);

  $pdo->commit();
  echo json_encode(['success'=>true]);
} catch (Throwable $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  http_response_code(500);
  echo json_encode(['success'=>false,'message'=>'Erreur DB','error'=>$e->getMessage()]);
}
