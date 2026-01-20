<?php
header("Content-Type: application/json; charset=utf-8");

try {
  require __DIR__ . "/../vendor/autoload.php";

  $uri = getenv("MONGODB_URI");
  if (!$uri) throw new Exception("MONGODB_URI manquant");

  $client = new MongoDB\Client($uri);
  $client->selectDatabase("admin")->command(["ping" => 1]);

  echo json_encode(["success" => true, "message" => "MongoDB Atlas OK ✅"]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
