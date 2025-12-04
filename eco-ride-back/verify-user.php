<?php
// Cookie de session utilisable partout (important)
session_set_cookie_params(['path'=>'/','secure'=>!empty($_SERVER['HTTPS']),'httponly'=>true,'samesite'=>'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__.'/connexion.php';
require_once __DIR__.'/function-user.php'; // verifyuserLoginPassword($pdo,$email,$password)

$in = json_decode(file_get_contents('php://input'), true) ?: [];
$email = trim($in['email'] ?? '');
$pass  = $in['password'] ?? '';

if ($email==='' || $pass==='') { echo json_encode(['success'=>false,'message'=>'Champs vides']); exit; }

$user = verifyuserLoginPassword($pdo, $email, $pass);
if (!$user) { echo json_encode(['success'=>false,'message'=>'Identifiants incorrects']); exit; }

$_SESSION['user'] = [
  'id'        => (int)$user['id'],
  'username'  => $user['username'] ?? null,
  'email'     => $user['email'] ?? null,
  'role'      => $user['role'] ?? 'user',
  'back_role' => $user['back_role'] ?? 'none',
];
session_regenerate_id(true);

echo json_encode(['success'=>true, 'user'=>$_SESSION['user']]);
