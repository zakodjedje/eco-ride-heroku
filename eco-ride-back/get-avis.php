<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

// CORS (comme d’hab)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['http://localhost:8001', 'https://eco-ride1-9d735ec2b553.herokuapp.com'];
if ($origin && in_array($origin, $allowed, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header("Access-Control-Allow-Credentials: true");
  header("Access-Control-Allow-Headers: Content-Type");
  header("Access-Control-Allow-Methods: GET, OPTIONS");
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Paramètre ?trip_id=123
$trip_id = isset($_GET['trip_id']) ? (int)$_GET['trip_id'] : 0;
if ($trip_id <= 0) {
  http_response_code(400);
  echo json_encode(["success" => false, "message" => "trip_id manquant"]);
  exit;
}

try {
  require __DIR__ . "/../vendor/autoload.php";

  $uri = trim(getenv("MONGODB_URI") ?? "");
  if (!$uri) throw new Exception("MONGODB_URI manquant");

  $client = new MongoDB\Client($uri);
  $collection = $client->ecoride->reviews;

  $cursor = $collection->find(
    ["trip_id" => $trip_id],
    ["sort" => ["created_at" => -1]]
  );

  $reviews = [];
  foreach ($cursor as $r) {
    $reviews[] = [
      "_id" => (string)$r->_id,
      "trip_id" => $r["trip_id"],
      "author_user_id" => $r["author_user_id"] ?? null,
      "rating" => $r["rating"] ?? null,
      "comment" => $r["comment"] ?? "",
      "created_at" => isset($r["created_at"]) ? $r["created_at"]->toDateTime()->format("Y-m-d H:i:s") : null
    ];
  }

  echo json_encode(["success" => true, "reviews" => $reviews]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
