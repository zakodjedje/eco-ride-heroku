<?php
session_start();

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Credentials: true");

// CORS local + Heroku
$origin = $_SERVER["HTTP_ORIGIN"] ?? "";
$frontOrigin = getenv("FRONT_ORIGIN");
if ($origin === "http://localhost:8001" || ($frontOrigin && $origin === $frontOrigin)) {
  header("Access-Control-Allow-Origin: $origin");
}
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(204); exit; }

if (!isset($_SESSION["user"]["id"])) {
  http_response_code(401);
  echo json_encode(["success"=>false, "notConnected"=>true]);
  exit;
}

require_once __DIR__ . "/connexion.php";

$in = json_decode(file_get_contents("php://input"), true) ?? [];
$reservationId = (int)($in["reservation_id"] ?? 0);
$status = $in["status"] ?? "";

if (!$reservationId || !in_array($status, ["accepted", "cancelled"], true)) {
  http_response_code(400);
  echo json_encode(["success"=>false, "message"=>"Paramètres invalides"]);
  exit;
}

$userId = (int)$_SESSION["user"]["id"];

try {
  // 1) Vérifier que je suis bien le conducteur de cette réservation
  $stmt = $pdo->prepare("
    SELECT r.id, td.user_id AS driver_user_id
    FROM reservation r
    JOIN trip td ON td.id = r.driver_trip_id
    WHERE r.id = :rid
    LIMIT 1
  ");
  $stmt->execute([":rid" => $reservationId]);
  $row = $stmt->fetch(PDO::FETCH_ASSOC);

  if (!$row) {
    http_response_code(404);
    echo json_encode(["success"=>false, "message"=>"Réservation introuvable"]);
    exit;
  }

  if ((int)$row["driver_user_id"] !== $userId) {
    http_response_code(403);
    echo json_encode(["success"=>false, "message"=>"Interdit (pas conducteur)"]);
    exit;
  }

  // 2) Update du statut (seulement si pending)
  $stmt = $pdo->prepare("
    UPDATE reservation
    SET status = :st
    WHERE id = :rid AND status = 'pending'
  ");
  $stmt->execute([":st" => $status, ":rid" => $reservationId]);

  if ($stmt->rowCount() !== 1) {
    echo json_encode(["success"=>false, "message"=>"Déjà traité ou pas pending"]);
    exit;
  }

  echo json_encode(["success"=>true, "message"=>"Statut mis à jour", "status"=>$status]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success"=>false, "error"=>$e->getMessage()]);
}
