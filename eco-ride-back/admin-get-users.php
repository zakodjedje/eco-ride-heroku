<?php
// admin-get-users.php
$ALLOWED_BACK_ROLES = ['admin']; // réservé admin
require __DIR__ . '/require-backrole.php';

// ... ta logique (ex: SELECT * FROM users ...)
echo json_encode(['ok' => true, 'users' => []]);
