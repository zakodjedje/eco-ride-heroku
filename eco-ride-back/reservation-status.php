<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: http://localhost:8001');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

require __DIR__.'/connexion.php';

$ALLOWED = ['accepted','ongoing','completed','cancelled'];

try {
  $in = json_decode(file_get_contents('php://input'), true) ?? [];
  $tripRef = isset($in['tripRef']) ? trim((string)$in['tripRef']) : '';
  $status  = isset($in['status'])  ? trim((string)$in['status'])  : '';

  if ($tripRef === '' || !in_array($status, $ALLOWED, true)) {
    http_response_code(422);
    echo json_encode(['success'=>false,'error'=>'tripRef ou status invalide']); exit;
  }

  // Trouver la réservation
  $stmt = $pdo->prepare("SELECT * FROM reservation WHERE trip_ref=?");
  $stmt->execute([$tripRef]);
  $res = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$res) { http_response_code(404); echo json_encode(['success'=>false,'error'=>'reservation introuvable']); exit; }

  // Mettre les timestamps utiles
  $sql = "UPDATE reservation SET status=?";
  $params = [$status];

  if ($status === 'ongoing') { $sql .= ", started_at=NOW()"; }
  if ($status === 'completed' || $status === 'cancelled') { $sql .= ", ended_at=NOW()"; }

  $sql .= " WHERE id=?";
  $params[] = $res['id'];

  $stmt = $pdo->prepare($sql);
  $stmt->execute($params);

  echo json_encode(['success'=>true]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['success'=>false,'error'=>$e->getMessage()]);
}
