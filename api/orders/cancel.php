<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();
$orderId = (int) ($body['id'] ?? $_GET['id'] ?? 0);

if ($orderId <= 0) {
    jsonResponse(false, 'Order ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1');
$stmt->execute([$orderId, $user['id']]);
$order = $stmt->fetch();

if (!$order) {
    jsonResponse(false, 'Order not found.', null, [], 404);
}
if ($order['status'] !== 'pending') {
    jsonResponse(false, 'Only pending orders can be cancelled.', null, [], 400);
}

try {
    $pdo->beginTransaction();

    $pdo->prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?")->execute([$orderId]);

    // Restore product stock
    $itemsStmt = $pdo->prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?');
    $itemsStmt->execute([$orderId]);
    $restoreStmt = $pdo->prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    foreach ($itemsStmt->fetchAll() as $item) {
        $restoreStmt->execute([$item['quantity'], $item['product_id']]);
    }

    $pdo->prepare('INSERT INTO notifications (user_id, title, message, is_read) VALUES (?, ?, ?, 0)')
        ->execute([
            $user['id'],
            "Order #{$orderId} Cancelled",
            "Your ShoeZone order #{$orderId} has been cancelled.",
        ]);

    $pdo->commit();
    jsonResponse(true, 'Order cancelled successfully.', ['id' => $orderId, 'status' => 'cancelled']);
} catch (Throwable $e) {
    $pdo->rollBack();
    jsonResponse(false, 'Failed to cancel order.', null, [], 500);
}
