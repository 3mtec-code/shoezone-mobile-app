<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();
$id = isset($body['id']) ? (int) $body['id'] : 0;

$pdo = getDbConnection();
if ($id > 0) {
    $stmt = $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $user['id']]);
} else {
    $stmt = $pdo->prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?');
    $stmt->execute([$user['id']]);
}

jsonResponse(true, 'Notifications marked as read.', null);
