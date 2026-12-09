<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
$user = requireAuth();
$body = getJsonBody();

$id = (int) ($body['id'] ?? 0);
$quantity = (int) ($body['quantity'] ?? 0);

if ($id <= 0) {
    jsonResponse(false, 'Cart item ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare(
    'SELECT ci.id, p.stock
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.id = ? AND ci.user_id = ?
     LIMIT 1'
);
$stmt->execute([$id, $user['id']]);
$item = $stmt->fetch();

if (!$item) {
    jsonResponse(false, 'Cart item not found.', null, [], 404);
}

if ($quantity <= 0) {
    $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?')->execute([$id, $user['id']]);
    jsonResponse(true, 'Item removed from cart.', null);
}

if ($quantity > (int) $item['stock']) {
    jsonResponse(false, "Only {$item['stock']} item(s) available in stock.", null, [], 400);
}

$pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?')->execute([$quantity, $id, $user['id']]);

jsonResponse(true, 'Cart updated.', ['id' => $id, 'quantity' => $quantity]);
