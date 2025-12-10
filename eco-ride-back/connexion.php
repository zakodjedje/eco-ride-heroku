<?php
/**
 * connexion.php — fournit $pdo
 * - En prod Heroku : utilise JAWSDB_URL (ou CLEARDB/JAWSDB_MARIA)
 * - En local      : garde tes paramètres (root/root, base "eco-ride")
 */

$charset = 'utf8mb4';

/* 1) TENTE D'ABORD HEROKU (JAWSDB / CLEARDB) */
$url = getenv('JAWSDB_URL')
    ?: getenv('JAWSDB_MARIA_URL')
    ?: getenv('CLEARDB_DATABASE_URL')
    ?: '';

if ($url) {
  // ex: mysql://user:pass@host:port/dbname
  $p = parse_url($url);
  $host = $p['host'] ?? '127.0.0.1';
  $port = isset($p['port']) ? (int)$p['port'] : 3306;
  $user = $p['user'] ?? 'root';
  $pass = $p['pass'] ?? '';
  $db   = isset($p['path']) ? ltrim($p['path'], '/') : 'eco-ride';
} else {
  /* 2) SINON → TON ANCIEN RÉGLAGE LOCAL (conservé) */
  // Astuce: préfère 127.0.0.1 à "localhost" pour éviter les soucis de socket
  $host = '127.0.0.1';
  $port = 3306;
  $db   = 'eco-ride';
  $user = 'root';
  $pass = 'root';
}

/* 3) CONNEXION PDO */
$dsn = "mysql:host={$host};port={$port};dbname={$db};charset={$charset}";
$options = [
  PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
  PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
  $pdo = new PDO($dsn, $user, $pass, $options);
} catch (Throwable $e) {
  // IMPORTANT: ne pas "die()" avec un texte brut (ça casse ton JSON côté front)
  if (!headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
  }
  echo json_encode(['success'=>false,'message'=>'Base de données indisponible']);
  exit;
}






$host = 'localhost';
$dbname = 'eco-ride';
$user = 'root';
$password = 'root';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die("Erreur de connexion : " . $e->getMessage());
}
