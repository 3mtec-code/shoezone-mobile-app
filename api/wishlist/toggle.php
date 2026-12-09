<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();
$productId = (int) ($body['product_id'] ?? 0);

if ($productId <= 0) {
    jsonResponse(false, 'Product ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$pCheck = $pdo->prepare('SELECT id FROM products WHERE id = ? LIMIT 1');
$pCheck->execute([$productId]);
if (!$pCheck->fetch()) {
    jsonResponse(false, 'Product not found.', null, [], 404);
}

$check = $pdo->prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ? LIMIT 1');
$check->execute([$user['id'], $productId]);
$existing = $check->fetch();

if ($existing) {
    $pdo->prepare('DELETE FROM wishlist WHERE id = ?')->execute([$existing['id']]);
    jsonResponse(true, 'Removed from wishlist.', ['product_id' => $productId, 'wishlisted' => false]);
} else {
    $pdo->prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)')->execute([$user['id'], $productId]);
    jsonResponse(true, 'Added to wishlist.', ['product_id' => $productId, 'wishlisted' => true]);
}
