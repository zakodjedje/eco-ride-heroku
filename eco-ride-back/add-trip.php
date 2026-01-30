<?php
session_start();

/* =======================
   CORS (local + Heroku)
   ======================= */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowedOrigins = [
  'http://localhost:8001',
  'http://127.0.0.1:8001',
];

$frontOrigin = getenv('FRONT_ORIGIN'); // ex: https://ton-front.herokuapp.com
if ($frontOrigin) $allowedOrigins[] = $frontOrigin;

if ($origin && in_array($origin, $allowedOrigins, true)) {
  header("Access-Control-Allow-Origin: $origin");
}

header("Content-Type: application/json; charset=utf-8");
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

// ✅ role propre
if ($role !== "rider" && $role !== "driver") $role = "rider";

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
if (strlen($date_heure) === 16) { // "YYYY-MM-DD HH:MM"
  $date_heure .= ":00";
}

$myUserId = (int)$_SESSION["user"]["id"];

try {
  /* =======================
     1) INSERT TRIP
     ======================= */
  $sql = "INSERT INTO trip (depart, arrivee, date_heure, prix, car_id, user_id, role, status, seats, desired_time)
          VALUES (:depart, :arrivee, :date_heure, :prix, :car_id, :user_id, :role, :status, :seats, :desired_time)";

  $stmt = $pdo->prepare($sql);
  $stmt->execute([
    ":depart" => $depart,
    ":arrivee" => $arrivee,
    ":date_heure" => $date_heure,
    ":prix" => $prix,
    ":car_id" => ($car_id === "" ? null : $car_id),
    ":user_id" => $myUserId,
    ":role" => $role,
    ":status" => $status,
    ":seats" => ($seats === "" ? null : $seats),
    ":desired_time" => ($desired_time === "" ? null : $desired_time),
  ]);

  $newTripId = (int)$pdo->lastInsertId();

  /* =======================
     2) TENTATIVE MATCH AUTO
     ======================= */
  $wantedRole = ($role === "rider") ? "driver" : "rider";

  // On fait la partie "match" en transaction : si ça échoue, le trip reste open (insert déjà fait)
  $pdo->beginTransaction();

  // Cherche le meilleur match (même depart/arrivee, même jour, ±60 min, open, pas déjà matché)
  $stmtFind = $pdo->prepare("
    SELECT id, user_id, role, date_heure
    FROM trip
    WHERE role = :wantedRole
      AND status = 'open'
      AND matched_with IS NULL
      AND user_id <> :uid
      AND depart = :depart
      AND arrivee = :arrivee
      AND DATE(date_heure) = DATE(:dh)
      AND ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) <= 60
    ORDER BY ABS(TIMESTAMPDIFF(MINUTE, date_heure, :dh)) ASC
    LIMIT 1
    FOR UPDATE
  ");

  $stmtFind->execute([
    ":wantedRole" => $wantedRole,
    ":uid" => $myUserId,
    ":depart" => $depart,
    ":arrivee" => $arrivee,
    ":dh" => $date_heure,
  ]);

  $other = $stmtFind->fetch(PDO::FETCH_ASSOC);

  if (!$other) {
    // pas de match -> on commit (aucun changement)
    $pdo->commit();

    echo json_encode([
      "success" => true,
      "matched" => false,
      "message" => "Trajet ajouté ✅ (aucun match pour l’instant)",
      "trip_id" => $newTripId
    ]);
    exit;
  }

  $otherTripId = (int)$other["id"];

  // Déterminer rider_trip_id et driver_trip_id
  if ($role === "rider") {
    $riderTripId = $newTripId;
    $driverTripId = $otherTripId;
  } else {
    $driverTripId = $newTripId;
    $riderTripId = $otherTripId;
  }

  // trip_ref court (<= 40)
  $matchRef = 'M' . date('ymdHis')
    . '-' . base_convert((string)$riderTripId, 10, 36)
    . '-' . base_convert((string)$driverTripId, 10, 36)
    . '-' . substr(bin2hex(random_bytes(2)), 0, 4);

  // Créer reservation
  $stmtRes = $pdo->prepare("
    INSERT INTO reservation (trip_ref, rider_trip_id, driver_trip_id, status)
    VALUES (:ref, :r, :d, 'pending')
  ");
  $stmtRes->execute([
    ":ref" => $matchRef,
    ":r" => $riderTripId,
    ":d" => $driverTripId,
  ]);
  $reservationId = (int)$pdo->lastInsertId();

  // Update des 2 trips -> matched + matched_with (sécurisé)
  $stmtUp = $pdo->prepare("
    UPDATE trip
    SET status='matched', matched_with=:other
    WHERE id=:id AND status='open' AND matched_with IS NULL
  ");

  // new trip
  $stmtUp->execute([":other" => $otherTripId, ":id" => $newTripId]);
  if ($stmtUp->rowCount() !== 1) {
    throw new Exception("Ton trajet vient d'être matché par quelqu'un d'autre");
  }

  // other trip
  $stmtUp->execute([":other" => $newTripId, ":id" => $otherTripId]);
  if ($stmtUp->rowCount() !== 1) {
    throw new Exception("Le trajet matché n'est plus disponible");
  }

  $pdo->commit();

  echo json_encode([
    "success" => true,
    "matched" => true,
    "message" => "Match ✅ Réservation créée",
    "trip_id" => $newTripId,
    "reservation_id" => $reservationId,
    "trip_ref" => $matchRef,
    "rider_trip_id" => $riderTripId,
    "driver_trip_id" => $driverTripId
  ]);

} catch (Throwable $e) {
  if ($pdo->inTransaction()) $pdo->rollBack();
  http_response_code(500);
  echo json_encode(["success" => false, "message" => "Erreur serveur", "error" => $e->getMessage()]);
}
