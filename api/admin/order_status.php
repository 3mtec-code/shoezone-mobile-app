<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
requireAdmin();
$body = getJsonBody();

$orderId = (int) ($body['order_id'] ?? $body['id'] ?? 0);
$newStatus = strtolower(trim((string) ($body['status'] ?? '')));

$allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
if ($orderId <= 0 || !in_array($newStatus, $allowed, true)) {
    jsonResponse(false, 'Valid order ID and status are required.', null, [], 422);
}

// Strict e-commerce state machine transitions
$transitions = [
    'pending' => ['confirmed', 'cancelled'],
    'confirmed' => ['shipped', 'cancelled'],
    'shipped' => ['delivered'],
    'delivered' => [],
    'cancelled' => [],
];

$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);

$stmt = $pdo->prepare('SELECT id, user_id, status, payment_method, payment_status FROM orders WHERE id = ? LIMIT 1');
$stmt->execute([$orderId]);
$order = $stmt->fetch();

if (!$order) {
    jsonResponse(false, 'Order not found.', null, [], 404);
}

$oldStatus = (string) $order['status'];
if ($oldStatus === $newStatus) {
    jsonResponse(true, 'Order status unchanged.', ['id' => $orderId, 'status' => $newStatus]);
}

$validNext = $transitions[$oldStatus] ?? [];
if (!in_array($newStatus, $validNext, true)) {
    $nextText = empty($validNext) ? 'none (final state)' : implode(', ', $validNext);
    jsonResponse(
        false,
        "Invalid status transition from '{$oldStatus}' to '{$newStatus}'. Allowed next: {$nextText}.",
        null,
        [],
        400
    );
}

try {
    $pdo->beginTransaction();

    $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$newStatus, $orderId]);

    // If transitioning to cancelled, restore stock and mark paid orders as refunded
    if ($newStatus === 'cancelled') {
        $itemsStmt = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
        $itemsStmt->execute([$orderId]);
        $restoreStmt = $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
        foreach ($itemsStmt->fetchAll() as $item) {
            $restoreStmt->execute([$item['quantity'], $item['product_id']]);
        }
        if (($order['payment_status'] ?? 'unpaid') === 'paid') {
            $pdo->prepare("UPDATE orders SET payment_status = 'refunded' WHERE id = ?")->execute([$orderId]);
        }
    }

    // COD order automatically marked paid when delivered
    if ($newStatus === 'delivered' && $order['payment_method'] === 'cod') {
        $pdo->prepare("UPDATE orders SET payment_status = 'paid' WHERE id = ?")->execute([$orderId]);
    }

    $label = ucfirst($newStatus);
    $pdo->prepare('INSERT INTO notifications (user_id, title, message, is_read) VALUES (?, ?, ?, 0)')
        ->execute([
            $order['user_id'],
            "Order #{$orderId} {$label}",
            "Your ShoeZone order #{$orderId} status has been updated to {$label}.",
        ]);

    $pdo->commit();
    jsonResponse(true, "Order status updated to {$label}.", [
        'id' => $orderId,
        'status' => $newStatus,
    ]);
} catch (Throwable $e) {
    $pdo->rollBack();
    jsonResponse(false, 'Failed to update order status.', null, [], 500);
}
