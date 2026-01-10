<?php
//$host = 'localhost';
//$dbname = 'eco-ride';
//$user = 'root';
//$password = 'root';

//try {
    //$pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $password);
    //$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
//} catch (PDOException $e) {
    //die("Erreur de connexion : " . $e->getMessage());
//}

// db.php
$env = getenv("JAWSDB_URL");

if ($env) {
  // Exemple: mysql://user:pass@host:3306/dbname
  $url = parse_url($env);

  $host = $url["host"];
  $db   = ltrim($url["path"], "/");
  $user = $url["user"];
  $pass = $url["pass"];
  $port = $url["port"] ?? 3306;
} else {
  // Local
  $host = "localhost";
  $db   = "eco_ride";
  $user = "root";
  $pass = "";
  $port = 3306;
}

try {
  $pdo = new PDO(
    "mysql:host=$host;port=$port;dbname=$db;charset=utf8mb4",
    $user,
    $pass,
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
  );
} catch (PDOException $e) {
  header("Content-Type: application/json; charset=utf-8");
  echo json_encode(["success" => false, "message" => "Erreur DB"]);
  exit;
}
