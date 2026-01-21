<?php
session_start();

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: http://localhost:8001");
header("Access-Control-Allow-Credentials: true");

if (!isset($_SESSION['user']['id'])) {
  http_response_code(401);
  echo json_encode(["success" => false, "message" => "Non connecté"]);
  exit;
}

require_once __DIR__ . "/connexion.php";

$userId = (int)$_SESSION['user']['id'];

try {
  /**
   * ⚠️ IMPORTANT :
   * adapte les noms des colonnes selon ta table trip
   * (tu peux me coller DESCRIBE trip si tu veux)
   */
  $sql = "SELECT id, depart, arrivee, date_heure, status
          FROM trip
          WHERE user_id = :uid
          ORDER BY date_heure DESC";

  $stmt = $pdo->prepare($sql);
  $stmt->execute([":uid" => $userId]);

  $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

  // format simple pour le front
  $covoits = [];
  foreach ($rows as $r) {
    $covoits[] = [
      "id" => (int)$r["id"],
      "title" => "Covoit #" . $r["id"],
      "date_heure" => $r["date_heure"],
      "depart" => $r["departure"],
      "arrivee" => $r["arrival"],
      "status" => $r["status"] ?? null,
    ];
  }

  echo json_encode(["success" => true, "covoits" => $covoits]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
