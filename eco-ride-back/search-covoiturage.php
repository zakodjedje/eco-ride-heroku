<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

// CORS souple (local + prod)
if (!empty($_SERVER['HTTP_ORIGIN'])) {
  header("Access-Control-Allow-Origin: " . $_SERVER['HTTP_ORIGIN']);
  header("Vary: Origin");
}
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$in = json_decode(file_get_contents('php://input'), true) ?: [];
$depart     = trim($in['depart'] ?? '');
$arrivee    = trim($in['arrivee'] ?? '');
$date       = trim($in['date'] ?? '');
$role       = $in['role'] ?? 'rider';
$filterType = $in['filterType'] ?? 'all';

if ($depart === '' || $arrivee === '' || $date === '') {
  echo json_encode(['success'=>false,'message'=>'Paramètres manquants']); exit;
}

// TODO: brancher ta base. Pour tester on renvoie du fake.
$fake = [
  [
    'id'=> 101, 'depart'=> $depart, 'arrivee'=> $arrivee,
    'depart_at'=> $date . " 08:30:00", 'price_eur'=> 12,
    'driver_username'=> 'alice', 'driver_note'=> 9
  ],
  [
    'id'=> 102, 'depart'=> $depart, 'arrivee'=> $arrivee,
    'depart_at'=> $date . " 15:00:00", 'price_eur'=> 16,
    'driver_username'=> 'bob', 'driver_note'=> 7
  ],
];

if ($filterType === 'price')  $fake = array_values(array_filter($fake, fn($x) => ($x['price_eur'] ?? 999) <= 15));
if ($filterType === 'note')   $fake = array_values(array_filter($fake, fn($x) => ($x['driver_note'] ?? 0) >= 8));

echo json_encode(['success'=>true, 'items'=>$fake]);
