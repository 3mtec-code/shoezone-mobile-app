<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$token = getBearerToken();

if ($token !== null) {
    $pdo = getDbConnection();
    $stmt = $pdo->prepare('DELETE FROM auth_tokens WHERE token = ?');
    $stmt->execute([$token]);
}

jsonResponse(true, 'Logged out successfully.', null);
