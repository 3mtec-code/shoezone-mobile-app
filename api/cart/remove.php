<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'DELETE']);
$user = requireAuth();
$body = getJsonBody();
$id = (int) ($body['id'] ?? $_GET['id'] ?? 0);

if ($id <= 0) {
    jsonResponse(false, 'Cart item ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?');
$stmt->execute([$id, $user['id']]);

if ($stmt->rowCount() === 0) {
    jsonResponse(false, 'Cart item not found.', null, [], 404);
}

jsonResponse(true, 'Item removed from cart.', null);
