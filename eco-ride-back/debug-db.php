<?php
header('Content-Type: application/json; charset=utf-8');

$jaws = getenv('JAWSDB_URL');
if (!$jaws) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'JAWSDB_URL absent'], JSON_PRETTY_PRINT);
  exit;
}

$parts = parse_url($jaws);
$host = $parts['host'] ?? '';
$user = $parts['user'] ?? '';
$pass = $parts['pass'] ?? '';
$db   = isset($parts['path']) ? ltrim($parts['path'], '/') : '';
$port = $parts['port'] ?? 3306;

try {
  $pdo = new PDO(
    "mysql:host=$host;port=$port;dbname=$db;charset=utf8mb4",
    $user,
    $pass,
    [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]
  );

  $info = $pdo->query("SELECT DATABASE() AS db, @@hostname AS host, @@port AS port")->fetch();

  $counts = $pdo->query("
    SELECT 'user' AS t, COUNT(*) AS n FROM `user`
    UNION ALL SELECT 'car', COUNT(*) FROM `car`
    UNION ALL SELECT 'trip', COUNT(*) FROM `trip`
    UNION ALL SELECT 'reservation', COUNT(*) FROM `reservation`
  ")->fetchAll();

  echo json_encode(['ok' => true, 'info' => $info, 'counts' => $counts], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_PRETTY_PRINT);
}
