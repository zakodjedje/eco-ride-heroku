<?php
require __DIR__ . '/config/db.php'; // adapte le chemin si besoin

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = db();

    $info = $pdo->query("SELECT DATABASE() AS db, @@hostname AS host, @@port AS port")->fetch(PDO::FETCH_ASSOC);

    $counts = $pdo->query("
        SELECT 'user' AS t, COUNT(*) AS n FROM `user`
        UNION ALL SELECT 'car', COUNT(*) FROM `car`
        UNION ALL SELECT 'trip', COUNT(*) FROM `trip`
        UNION ALL SELECT 'reservation', COUNT(*) FROM `reservation`
    ")->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(['ok' => true, 'info' => $info, 'counts' => $counts], JSON_PRETTY_PRINT);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_PRETTY_PRINT);
}
