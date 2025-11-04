<?php
// --- Réponse JSON simple
header("Content-Type: application/json; charset=utf-8");

// --- (Option) CORS si front ≠ back (ex: 8001 -> 8000). Adapte l'origine si besoin.
header("Access-Control-Allow-Origin: http://localhost:8001");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

try {
  // 1) Lire le corps JSON
  $in = json_decode(file_get_contents('php://input'), true);
  if (!is_array($in)) {
    http_response_code(400);
    echo json_encode(['success'=>false, 'error'=>'Corps JSON invalide']); exit;
  }

  // 2) Récupérer champs
  $tripRef     = isset($in['tripRef']) ? trim($in['tripRef']) : '';
  $note        = isset($in['note']) ? (int)$in['note'] : 0;
  $commentaire = isset($in['commentaire']) ? trim($in['commentaire']) : '';
  $author      = isset($in['author']) ? $in['author'] : null; // optionnel

  // 3) Validations minimales
  if ($tripRef === '' || $note < 1 || $note > 5) {
    http_response_code(422);
    echo json_encode(['success'=>false, 'error'=>'Paramètres invalides']); exit;
  }

  // 4) Connexion MongoDB (driver PHP natif)
  $manager = new MongoDB\Driver\Manager("mongodb://127.0.0.1:27017");

  // 5) Préparer le document
  $doc = [
    'tripRef'     => $tripRef,
    'note'        => $note,
    'commentaire' => $commentaire,
    'author'      => $author,
    'dateAvis'    => new MongoDB\BSON\UTCDateTime((int)(microtime(true)*1000)),
  ];

  // 6) Insertion
  $bulk = new MongoDB\Driver\BulkWrite();
  $bulk->insert($doc);
  $manager->executeBulkWrite('ecoride.avis', $bulk);

  // 7) Réponse
  echo json_encode(['success'=>true]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['success'=>false, 'error'=>$e->getMessage()]);
}
