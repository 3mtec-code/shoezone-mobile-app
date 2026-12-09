<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
requireAdmin();
$body = getJsonBody();

$orderId = (int) ($body['order_id'] ?? $body['id'] ?? 0);
$paymentStatus = strtolower(trim((string) ($body['payment_status'] ?? '')));

$allowed = ['unpaid', 'pending_verification', 'paid', 'refunded'];
if ($orderId <= 0 || !in_array($paymentStatus, $allowed, true)) {
    jsonResponse(false, 'Valid order ID and payment status are required.', null, [], 422);
}

$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);

$stmt = $pdo->prepare('SELECT id, user_id, payment_status FROM orders WHERE id = ? LIMIT 1');
$stmt->execute([$orderId]);
$order = $stmt->fetch();

if (!$order) {
    jsonResponse(false, 'Order not found.', null, [], 404);
}

$pdo->prepare('UPDATE orders SET payment_status = ? WHERE id = ?')->execute([$paymentStatus, $orderId]);

$label = ucwords(str_replace('_', ' ', $paymentStatus));
$pdo->prepare('INSERT INTO notifications (user_id, title, message, is_read) VALUES (?, ?, ?, 0)')
    ->execute([
        $order['user_id'],
        "Order #{$orderId} Payment: {$label}",
        "Payment status for your ShoeZone order #{$orderId} is now {$label}.",
    ]);

jsonResponse(true, "Payment status updated to {$label}.", [
    'id' => $orderId,
    'payment_status' => $paymentStatus,
]);
