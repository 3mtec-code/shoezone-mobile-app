<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$pdo = getDbConnection();

$stmt = $pdo->prepare(
    'SELECT id, user_id, title, message, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC'
);
$stmt->execute([$user['id']]);

$items = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'user_id' => (int) $row['user_id'],
        'title' => (string) $row['title'],
        'message' => (string) $row['message'],
        'is_read' => (int) $row['is_read'] === 1,
        'created_at' => (string) $row['created_at'],
    ];
}, $stmt->fetchAll());

jsonResponse(true, 'Notifications loaded.', $items);
