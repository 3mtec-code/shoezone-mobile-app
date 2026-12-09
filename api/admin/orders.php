<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
requireAdmin();
$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);

$status = strtolower(trim((string) ($_GET['status'] ?? '')));
$where = '';
$params = [];

$allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
if ($status !== '' && in_array($status, $allowed, true)) {
    $where = 'WHERE o.status = ?';
    $params[] = $status;
}

$stmt = $pdo->prepare(
    "SELECT
        o.*,
        u.full_name AS customer_name,
        u.email AS customer_email,
        COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id), 0) AS item_count
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     {$where}
     ORDER BY o.created_at DESC, o.id DESC"
);
$stmt->execute($params);

$orders = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'user_id' => (int) $row['user_id'],
        'customer_name' => (string) $row['customer_name'],
        'customer_email' => (string) $row['customer_email'],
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

jsonResponse(true, 'Admin orders loaded.', $orders);
