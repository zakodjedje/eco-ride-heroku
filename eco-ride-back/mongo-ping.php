<?php
header("Content-Type: application/json; charset=utf-8");

echo json_encode([
  "success" => true,
  "message" => "mongo-ping visible ✅ (fichier trouvé)"
]);
