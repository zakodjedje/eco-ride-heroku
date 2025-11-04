<?php
// admin-user-delete.php
$ALLOWED_BACK_ROLES = ['admin'];
require __DIR__ . '/require-backrole.php';
require __DIR__ . '/connexion.php'; // $pdo
header('Content-Type: application/json; charset=utf-8');

try {
  $input = json_decode(file_get_contents('php://input'), true) ?? [];
  $targetId = (int)($input['user_id'] ?? 0);
  if (!$targetId) { http_response_code(400); echo json_encode(['ok'=>false,'error'=>'bad_input']); exit; }

  // empêcher l'admin de se supprimer lui-même (optionnel)
  $me = (int)($_SESSION['user']['id'] ?? 0);
  if ($targetId === $me) { http_response_code(400); echo json_encode(['ok'=>false,'error'=>"can't_delete_self"]); exit; }

  // vérifier que la cible est bien un client (back_role='none')
  $stmt = $pdo->prepare("SELECT id, back_role FROM user WHERE id = :id LIMIT 1");
  $stmt->execute([':id' => $targetId]);
  $u = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$u) { http_response_code(404); echo json_encode(['ok'=>false,'error'=>'not_found']); exit; }
  if ($u['back_role'] !== 'none') { http_response_code(403); echo json_encode(['ok'=>false,'error'=>'not_a_client']); exit; }

  // suppression
  $del = $pdo->prepare("DELETE FROM user WHERE id = :id LIMIT 1");
  $del->execute([':id' => $targetId]);
  if ($del->rowCount() === 1) {
    echo json_encode(['ok'=>true, 'deleted_id'=>$targetId]);
  } else {
    http_response_code(500);
    echo json_encode(['ok'=>false,'error'=>'delete_failed']);
  }
} catch (Throwable $e) {
  // si contrainte FK (trips/avis liés), tu peux passer en "soft delete" (is_deleted=1)
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>'server_error','details'=>$e->getMessage()]);
}
