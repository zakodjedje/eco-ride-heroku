<?php
// admin-users-list.php
$ALLOWED_BACK_ROLES = ['admin'];
require __DIR__ . '/require-backrole.php';
require __DIR__ . '/connexion.php'; // $pdo
header('Content-Type: application/json; charset=utf-8');

try {
  $limit  = max(1, (int)($_GET['limit']  ?? 50));
  $offset = max(0, (int)($_GET['offset'] ?? 0));
  $q      = isset($_GET['q']) ? trim($_GET['q']) : '';

  $sql = "
    SELECT id, email, username, role, back_role
    FROM user
    WHERE back_role = 'none'
  ";

  $params = [];
  if ($q !== '') {
    $sql .= " AND (email LIKE :q OR username LIKE :q) ";
    $params[':q'] = "%{$q}%";
  }

  $sql .= " ORDER BY id DESC LIMIT :limit OFFSET :offset";

  $stmt = $pdo->prepare($sql);
  foreach ($params as $k => $v) { $stmt->bindValue($k, $v, PDO::PARAM_STR); }
  $stmt->bindValue(':limit',  $limit,  PDO::PARAM_INT);
  $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
  $stmt->execute();

  $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

  echo json_encode(['ok'=>true, 'items'=>$rows]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'server_error', 'details'=>$e->getMessage()]);
}
