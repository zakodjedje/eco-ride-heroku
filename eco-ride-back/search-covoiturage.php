<?php
session_start();
header("Access-Control-Allow-Origin: http://localhost:8001");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");
header('Content-Type: application/json');


// --- Session requise ---
$sessionUserId = $_SESSION['user_id'] ?? ($_SESSION['user']['id'] ?? null);
if (!$sessionUserId) {
  echo json_encode([
    'success'      => false,
    'notConnected' => true,
    'redirect'     => 'http://localhost:8001/signin'
  ]);
  exit;
}
$userId = (int)$sessionUserId;

require_once "connexion.php";

$data = json_decode(file_get_contents("php://input"), true);

$depart = trim($data["depart"]);
$arrivee = trim($data["arrivee"]);
$date = trim($data["date"]);
$role = trim($data["role"]);
$filterType = trim($data["filterType"]);




try {
    $sql = "
        SELECT t.id AS trip_id, t.depart, t.arrivee, t.date_heure, t.prix,
               u.id AS user_id, u.username, u.email, u.role
        FROM trip t
        JOIN user u ON t.user_id = u.id
        WHERE t.depart LIKE :depart
          AND t.arrivee LIKE :arrivee
          AND DATE(t.date_heure) = :date
    ";

    
    if ($filterType === "prix") {
        $sql .= " ORDER BY t.prix ASC";
    } elseif ($filterType === "note") {
       
        $sql .= " ORDER BY u.note DESC";
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ":depart" => "%$depart%",
        ":arrivee" => "%$arrivee%",
        ":date" => $date
    ]);

    $trips = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(["success" => true, "trips" => $trips]);
} catch (PDOException $e) {
    echo json_encode([
        "success" => false,
        "message" => "Erreur DB",
        "error" => $e->getMessage()
    ]);
}
