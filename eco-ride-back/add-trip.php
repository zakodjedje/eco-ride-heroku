<?php
session_start();

// JSON + CORS (local)
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: http://localhost:8001");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
  http_response_code(204);
  exit;
}

// ✅ user connecté ?
if (!isset($_SESSION["user"]["id"])) {
  http_response_code(401);
  echo json_encode(["success" => false, "message" => "Non connecté"]);
  exit;
}

require_once __DIR__ . "/connexion.php";

// ✅ Récup FormData OU JSON
$input = $_POST;
if (empty($input)) {
  $input = json_decode(file_get_contents("php://input"), true) ?? [];
}

$depart = trim($input["depart"] ?? "");
$arrivee = trim($input["arrivee"] ?? "");
$date_heure = trim($input["date_heure"] ?? "");
$prix = $input["prix"] ?? null;

$role = $input["role"] ?? "rider";          
$status = "open";                           
$car_id = $input["car_id"] ?? null;         
$seats = $input["seats"] ?? null;           
$desired_time = $input["desired_time"] ?? null;

// ✅ debug clair si manque
$missing = [];
if ($depart === "") $missing[] = "depart";
if ($arrivee === "") $missing[] = "arrivee";
if ($date_heure === "") $missing[] = "date_heure";
if ($prix === null || $prix === "") $missing[] = "prix";

if (!empty($missing)) {
  http_response_code(400);
  echo json_encode([
    "success" => false,
    "message" => "Champs manquants : " . implode(", ", $missing),
    "received" => $input
  ]);
  exit;
}

// ✅ conversion simple en format MySQL
$date_heure = str_replace("T", " ", $date_heure);

// si on a "YYYY-MM-DD HH:MM" on ajoute les secondes
if (strlen($date_heure) === 16) {
  $date_heure .= ":00";
}
error_log("date_heure reçue = " . $date_heure);


try {
  $sql = "INSERT INTO trip (depart, arrivee, date_heure, prix, car_id, user_id, role, status, seats, desired_time)
          VALUES (:depart, :arrivee, :date_heure, :prix, :car_id, :user_id, :role, :status, :seats, :desired_time)";

  $stmt = $pdo->prepare($sql);
  $stmt->execute([
    ":depart" => $depart,
    ":arrivee" => $arrivee,
    ":date_heure" => $date_heure,
    ":prix" => $prix,
    ":car_id" => ($car_id === "" ? null : $car_id),
    ":user_id" => (int)$_SESSION["user"]["id"],
    ":role" => $role,
    ":status" => $status,
    ":seats" => ($seats === "" ? null : $seats),
    ":desired_time" => ($desired_time === "" ? null : $desired_time),
  ]);

  echo json_encode([
    "success" => true,
    "message" => "Trajet ajouté ✅",
    "trip_id" => (int)$pdo->lastInsertId()
  ]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
