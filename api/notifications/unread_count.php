<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$pdo = getDbConnection();

$stmt = $pdo->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0');
$stmt->execute([$user['id']]);
$count = (int) $stmt->fetchColumn();

jsonResponse(true, 'Unread count loaded.', [
    'unread_count' => $count,
]);
