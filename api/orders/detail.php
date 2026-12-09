<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$orderId = (int) ($_GET['id'] ?? 0);

if ($orderId <= 0) {
    jsonResponse(false, 'Order ID is required.', null, [], 400);
}

$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);
$stmt = $pdo->prepare(
    'SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     WHERE o.id = ?
     LIMIT 1'
);
$stmt->execute([$orderId]);
$order = $stmt->fetch();

if (!$order) {
    jsonResponse(false, 'Order not found.', null, [], 404);
}

if ($user['role'] !== 'admin' && (int) $order['user_id'] !== (int) $user['id']) {
    jsonResponse(false, 'You do not have permission to view this order.', null, [], 403);
}

$itemsStmt = $pdo->prepare(
    'SELECT
        oi.*,
        p.image AS fallback_image,
        (SELECT pc.image FROM product_colors pc WHERE pc.product_id = oi.product_id ORDER BY pc.id ASC LIMIT 1) AS first_color_image
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?'
);
$itemsStmt->execute([$orderId]);
$items = array_map(static function (array $row): array {
    $img = $row['first_color_image'] ?: $row['fallback_image'];
    return [
        'id' => (int) $row['id'],
        'order_id' => (int) $row['order_id'],
        'product_id' => (int) $row['product_id'],
        'product_name' => (string) $row['product_name'],
        'color_name' => (string) ($row['color_name'] ?? 'Default'),
        'size' => (string) $row['size'],
        'quantity' => (int) $row['quantity'],
        'unit_price' => (float) $row['unit_price'],
        'image_url' => buildImageUrl($img),
    ];
}, $itemsStmt->fetchAll());

jsonResponse(true, 'Order details loaded.', [
    'id' => (int) $order['id'],
    'user_id' => (int) $order['user_id'],
    'customer_name' => (string) $order['customer_name'],
    'customer_email' => (string) $order['customer_email'],
    'total_amount' => (float) $order['total_amount'],
    'delivery_fee' => (float) $order['delivery_fee'],
    'status' => (string) $order['status'],
    'payment_method' => (string) $order['payment_method'],
    'payment_status' => (string) ($order['payment_status'] ?? 'unpaid'),
    'transaction_ref' => $order['transaction_ref'] !== null ? (string) $order['transaction_ref'] : null,
    'shipping_address' => (string) $order['shipping_address'],
    'phone' => (string) $order['phone'],
    'latitude' => $order['latitude'] !== null ? (float) $order['latitude'] : null,
    'longitude' => $order['longitude'] !== null ? (float) $order['longitude'] : null,
    'tracking_number' => 'SZ-TRK-' . str_pad((string) $order['id'], 5, '0', STR_PAD_LEFT),
    'estimated_delivery' => date('Y-m-d', strtotime((string) $order['created_at'] . ' +2 days')),
    'created_at' => (string) $order['created_at'],
    'items' => $items,
]);
