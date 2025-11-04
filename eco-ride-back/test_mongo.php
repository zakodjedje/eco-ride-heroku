<?php
echo 'ext mongodb = '.(extension_loaded('mongodb') ? 'YES' : 'NO')."<br>";
$manager = new MongoDB\Driver\Manager("mongodb://127.0.0.1:27017");
$manager->executeCommand("admin", new MongoDB\Driver\Command(["ping" => 1]));
echo "ping MongoDB OK";
