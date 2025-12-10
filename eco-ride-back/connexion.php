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
  $host = '127.0.0.1';   // (évite "localhost" pour les sockets)
  $port = 3306;
  $db   = 'eco-ride';
  $user = 'root';
  $pass = 'root';        // ← adapte si besoin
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
  // IMPORTANT: ne pas die/echo texte brut → on renvoie du JSON propre
  if (!headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
  }
  echo json_encode(['success'=>false,'message'=>'Base de données indisponible']);
  exit;
}
