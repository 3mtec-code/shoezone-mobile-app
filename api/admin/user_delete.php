<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'DELETE']);
$admin = requireAdmin();
$body = getJsonBody();

$userId = (int) ($body['user_id'] ?? $body['id'] ?? $_GET['id'] ?? 0);
if ($userId <= 0) {
    jsonResponse(false, 'User ID is required.', null, [], 422);
}

if ($userId === (int) $admin['id']) {
    jsonResponse(false, 'You cannot delete your own account.', null, [], 400);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('DELETE FROM users WHERE id = ?');
$stmt->execute([$userId]);

if ($stmt->rowCount() === 0) {
    jsonResponse(false, 'User not found.', null, [], 404);
}

jsonResponse(true, 'User deleted successfully.', null);
