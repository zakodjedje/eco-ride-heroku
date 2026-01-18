<?php
header("Content-Type: application/json; charset=utf-8");

try {
    // ✅ Autoload (marche si vendor est dans eco-ride-back OU à la racine)
    $autoload1 = __DIR__ . "/vendor/autoload.php";
    $autoload2 = __DIR__ . "/../vendor/autoload.php";

    if (file_exists($autoload1)) require $autoload1;
    elseif (file_exists($autoload2)) require $autoload2;
    else throw new Exception("vendor/autoload.php introuvable (composer non exécuté sur Heroku)");

    $uri = getenv("MONGODB_URI");
    if (!$uri) throw new Exception("MONGODB_URI manquant dans Heroku Config Vars");

    $client = new MongoDB\Client($uri);

    // ✅ Ping Mongo
    $client->selectDatabase("admin")->command(["ping" => 1]);

    echo json_encode([
        "success" => true,
        "message" => "MongoDB Atlas OK ✅"
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => $e->getMessage()
    ]);
}
