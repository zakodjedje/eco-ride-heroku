<?php
// Réponse JSON
header("Content-Type: application/json; charset=utf-8");

// (Option) CORS si front ≠ back (adapte l'origine)
header("Access-Control-Allow-Origin: http://localhost:8001");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    // 1) Récupérer la ref trajet
    $tripRef = isset($_GET['tripRef']) ? trim((string)$_GET['tripRef']) : '';
    if ($tripRef === '') {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'tripRef manquant']);
        exit;
    }

    // 2) Connexion MongoDB
    $manager = new MongoDB\Driver\Manager("mongodb://127.0.0.1:27017");

    // 3) Préparer la requête (filtre + tri par date décroissante si dispo)
    $filter  = ['tripRef' => $tripRef];
    $options = ['sort' => ['dateAvis' => -1]];
    $query   = new MongoDB\Driver\Query($filter, $options);

    // 4) Exécuter
    $cursor = $manager->executeQuery('ecoride.avis', $query);

    // 5) Normaliser les documents pour le front
    $items = [];
    foreach ($cursor as $doc) {
        // $doc est un objet BSON -> on passe en tableau PHP
        $d = json_decode(json_encode($doc), true);

        // Normalisation dateAvis (Extended JSON peut varier)
        $dateIso = null;
        if (isset($d['dateAvis']['$date'])) {
            // cas le plus courant : ISO 8601 direct
            $dateIso = $d['dateAvis']['$date'];
        } elseif (isset($d['dateAvis']['$numberLong'])) {
            // parfois c'est un timestamp ms
            $ms = (int)$d['dateAvis']['$numberLong'];
            $dateIso = gmdate('c', (int) floor($ms / 1000));
        }

        $items[] = [
            'tripRef'     => $d['tripRef']     ?? null,
            'note'        => $d['note']        ?? null,
            'commentaire' => $d['commentaire'] ?? '',
            'author'      => $d['author']      ?? null,
            'driver'      => $d['driver']      ?? null,
            'dateAvis'    => $dateIso,
        ];
    }

    // 6) Réponse simple
    echo json_encode(['success' => true, 'items' => $items]);

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
