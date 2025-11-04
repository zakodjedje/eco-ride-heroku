<?php
// employer-reviews-list.php
$ALLOWED_BACK_ROLES = ['employer']; // admin passe aussi
require __DIR__ . '/require-backrole.php';
header('Content-Type: application/json; charset=utf-8');

try {
  $limit  = max(1, (int)($_GET['limit']  ?? 100));
  $offset = max(0, (int)($_GET['offset'] ?? 0));

  $manager = new MongoDB\Driver\Manager("mongodb://127.0.0.1:27017");

  $filter  = [];
  $options = [
    'sort'  => ['dateAvis' => -1],   // plus récents d'abord
    'limit' => $limit,
    'skip'  => $offset
  ];

  $query  = new MongoDB\Driver\Query($filter, $options);
  $cursor = $manager->executeQuery('ecoride.avis', $query);

  $items = [];
  foreach ($cursor as $doc) {
    // _id -> string
    $id = (string)$doc->_id;

    // dateAvis -> ISO 8601
    $dateIso = null;
    if (isset($doc->dateAvis)) {
      if ($doc->dateAvis instanceof MongoDB\BSON\UTCDateTime) {
        $dateIso = $doc->dateAvis->toDateTime()->format('c');
      } elseif (is_numeric($doc->dateAvis)) {
        $dateIso = date('c', (int)$doc->dateAvis);
      } else {
        $dateIso = (string)$doc->dateAvis;
      }
    }

    // On renvoie les mêmes clés que ton front attend déjà
    $items[] = [
      'id'              => $id,
      'trip_id'         => isset($doc->tripRef)     ? (string)$doc->tripRef     : null,
      'rating'          => isset($doc->note)        ? (int)$doc->note           : null,
      'comment'         => isset($doc->commentaire) ? (string)$doc->commentaire : '',
      'created_at'      => $dateIso,
      // infos chauffeur/passager non stockées ici → null
      'driver_username' => null,
      'driver_email'    => null,
      'rider_username'  => null,
      'rider_email'     => null,
    ];
  }

  echo json_encode(['ok' => true, 'items' => $items]);

} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false, 'error'=>'server_error', 'details'=>$e->getMessage()]);
}
