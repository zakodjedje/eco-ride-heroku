<?php
session_start();

header("Content-Type: application/json; charset=utf-8");

// CORS (comme tes autres endpoints)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['http://localhost:8001', 'https://eco-ride1-9d735ec2b553.herokuapp.com'];
if ($origin && in_array($origin, $allowed, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header("Access-Control-Allow-Credentials: true");
  header("Access-Control-Allow-Headers: Content-Type");
  header("Access-Control-Allow-Methods: POST, OPTIONS");
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ✅ sécurité : user connecté ?
if (!isset($_SESSION['user']['id'])) {
  http_response_code(401);
  echo json_encode(["success" => false, "message" => "Non connecté"]);
  exit;
}

$input = json_decode(file_get_contents("php://input"), true) ?? [];

$trip_id = (int)($input['trip_id'] ?? 0);
$rating  = (int)($input['rating'] ?? 0);
$comment = trim($input['comment'] ?? '');

if ($trip_id <= 0 || $rating < 1 || $rating > 5) {
  http_response_code(400);
  echo json_encode(["success" => false, "message" => "trip_id ou rating invalide"]);
  exit;
}

try {
  require __DIR__ . "/../vendor/autoload.php";

  $uri = trim(getenv("MONGODB_URI") ?? "");
  if (!$uri) throw new Exception("MONGODB_URI manquant");

  $client = new MongoDB\Client($uri);
  $collection = $client->ecoride->reviews;

  $doc = [
    "trip_id" => $trip_id,
    "author_user_id" => (int)$_SESSION['user']['id'],
    "rating" => $rating,
    "comment" => $comment,
    "created_at" => new MongoDB\BSON\UTCDateTime()
  ];

  $res = $collection->insertOne($doc);

  echo json_encode([
    "success" => true,
    "message" => "Avis ajouté ✅",
    "insertedId" => (string)$res->getInsertedId()
  ]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
