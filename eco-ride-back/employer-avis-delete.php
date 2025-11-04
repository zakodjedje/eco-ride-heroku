<?php
// employer-review-delete.php
$ALLOWED_BACK_ROLES = ['employer'];
require __DIR__ . '/require-backrole.php';
header('Content-Type: application/json; charset=utf-8');

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$idStr = (string)($input['review_id'] ?? '');

if ($idStr === '' || !preg_match('/^[a-f0-9]{24}$/i', $idStr)) {
  http_response_code(400);
  echo json_encode(['ok'=>false, 'error'=>'bad_review_id']);
  exit;
}

try {
  $manager = new MongoDB\Driver\Manager("mongodb://127.0.0.1:27017");

  $bulk = new MongoDB\Driver\BulkWrite();
  $bulk->delete(['_id' => new MongoDB\BSON\ObjectId($idStr)], ['limit' => 1]);
  $result = $manager->executeBulkWrite('ecoride.avis', $bulk);

  if ($result->getDeletedCount() === 1) {
    echo json_encode(['ok'=>true, 'deleted_id'=>$idStr]);
  } else {
    http_response_code(404);
    echo json_encode(['ok'=>false, 'error'=>'not_found']);
  }

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'server_error', 'details'=>$e->getMessage()]);
}
