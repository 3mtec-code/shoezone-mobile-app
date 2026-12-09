<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();
$orderId = (int) ($body['order_id'] ?? $body['id'] ?? 0);

if ($orderId <= 0) {
    jsonResponse(false, 'Order ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$orderStmt = $pdo->prepare('SELECT id FROM orders WHERE id = ? AND user_id = ? LIMIT 1');
$orderStmt->execute([$orderId, $user['id']]);
if (!$orderStmt->fetch()) {
    jsonResponse(false, 'Order not found.', null, [], 404);
}

$itemsStmt = $pdo->prepare(
    'SELECT oi.product_id, oi.product_name, oi.color_name, oi.size, oi.quantity, p.stock
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?'
);
$itemsStmt->execute([$orderId]);
$orderItems = $itemsStmt->fetchAll();

if (empty($orderItems)) {
    jsonResponse(false, 'No items found in this order.', null, [], 400);
}

$addedCount = 0;
$skipped = [];

foreach ($orderItems as $item) {
    $pid = (int) $item['product_id'];
    $liveStock = (int) ($item['stock'] ?? 0);
    if ($liveStock <= 0) {
        $skipped[] = (string) $item['product_name'];
        continue;
    }

    // Match original color if still present, else first available color
    $cStmt = $pdo->prepare('SELECT id FROM product_colors WHERE product_id = ? AND color_name = ? LIMIT 1');
    $cStmt->execute([$pid, $item['color_name']]);
    $colorId = $cStmt->fetchColumn();
    if (!$colorId) {
        $fallbackColor = $pdo->prepare('SELECT id FROM product_colors WHERE product_id = ? ORDER BY id ASC LIMIT 1');
        $fallbackColor->execute([$pid]);
        $colorId = $fallbackColor->fetchColumn();
    }
    $resolvedColorId = $colorId ? (int) $colorId : null;
    $qtyToAdd = min((int) $item['quantity'], $liveStock);

    if ($resolvedColorId === null) {
        $exist = $pdo->prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND color_id IS NULL AND size = ? LIMIT 1');
        $exist->execute([$user['id'], $pid, $item['size']]);
    } else {
        $exist = $pdo->prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND color_id = ? AND size = ? LIMIT 1');
        $exist->execute([$user['id'], $pid, $resolvedColorId, $item['size']]);
    }
    $existing = $exist->fetch();

    if ($existing) {
        $newQty = min((int) $existing['quantity'] + $qtyToAdd, $liveStock);
        $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?')->execute([$newQty, $existing['id']]);
    } else {
        $pdo->prepare('INSERT INTO cart_items (user_id, product_id, color_id, size, quantity) VALUES (?, ?, ?, ?, ?)')
            ->execute([$user['id'], $pid, $resolvedColorId, $item['size'], $qtyToAdd]);
    }
    $addedCount++;
}

if ($addedCount === 0) {
    jsonResponse(false, 'All items from this order are currently out of stock.', null, [], 400);
}

$msg = $addedCount > 0 && empty($skipped)
    ? 'Order items added to your cart!'
    : "Added {$addedCount} item(s) to cart. Out of stock: " . implode(', ', $skipped);

jsonResponse(true, $msg, [
    'added_count' => $addedCount,
    'skipped_items' => $skipped,
]);
