<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);

$stmt = $pdo->prepare(
    'SELECT
        o.id,
        o.user_id,
        o.total_amount,
        o.delivery_fee,
        o.status,
        o.payment_method,
        o.payment_status,
        o.transaction_ref,
        o.shipping_address,
        o.phone,
        o.latitude,
        o.longitude,
        o.created_at,
        COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id), 0) AS item_count
     FROM orders o
     WHERE o.user_id = ?
     ORDER BY o.created_at DESC, o.id DESC'
);
$stmt->execute([$user['id']]);

$orders = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'user_id' => (int) $row['user_id'],
        'total_amount' => (float) $row['total_amount'],
        'delivery_fee' => (float) $row['delivery_fee'],
        'status' => (string) $row['status'],
        'payment_method' => (string) $row['payment_method'],
        'payment_status' => (string) ($row['payment_status'] ?? 'unpaid'),
        'transaction_ref' => $row['transaction_ref'] !== null ? (string) $row['transaction_ref'] : null,
        'shipping_address' => (string) $row['shipping_address'],
        'phone' => (string) $row['phone'],
        'latitude' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
        'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
        'item_count' => (int) $row['item_count'],
        'created_at' => (string) $row['created_at'],
    ];
}, $stmt->fetchAll());

jsonResponse(true, 'Orders loaded.', $orders);
