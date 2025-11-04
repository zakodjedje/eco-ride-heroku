<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require __DIR__.'/lib/db.php';

try {
  $tripRef = isset($_GET['tripRef']) ? trim((string)$_GET['tripRef']) : '';
  if ($tripRef === '') { http_response_code(422); echo json_encode(['success'=>false,'error'=>'tripRef manquant']); exit; }

  $stmt = $pdo->prepare("
    SELECT r.*, 
           tr1.from_city AS rider_from, tr1.to_city AS rider_to,
           tr2.from_city AS driver_from, tr2.to_city AS driver_to
    FROM reservation r
    JOIN trip tr1 ON tr1.id = r.rider_trip_id
    JOIN trip tr2 ON tr2.id = r.driver_trip_id
    WHERE r.trip_ref=?
  ");
  $stmt->execute([$tripRef]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$row) { http_response_code(404); echo json_encode(['success'=>false,'error'=>'not found']); exit; }

  echo json_encode(['success'=>true,'reservation'=>$row]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['success'=>false,'error'=>$e->getMessage()]);
}
