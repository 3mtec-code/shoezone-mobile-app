<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$admin = requireAdmin();
$pdo = getDbConnection();

$totalUsers = (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")->fetchColumn();
$totalProducts = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
$totalOrders = (int) $pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$totalRevenue = (float) $pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status != 'cancelled'")->fetchColumn();
$activeCartItemsCount = (int) $pdo->query('SELECT COALESCE(SUM(quantity), 0) FROM cart_items')->fetchColumn();

$statusStmt = $pdo->query('SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status');
$ordersByStatus = [
    'pending' => 0,
    'confirmed' => 0,
    'shipped' => 0,
    'delivered' => 0,
    'cancelled' => 0,
];
foreach ($statusStmt->fetchAll() as $row) {
    $ordersByStatus[(string) $row['status']] = (int) $row['cnt'];
}

$lowStockStmt = $pdo->query(
    'SELECT
        p.id, p.name, p.stock, p.price, p.image AS fallback_image,
        (SELECT pc.image FROM product_colors pc WHERE pc.product_id = p.id ORDER BY pc.id ASC LIMIT 1) AS first_color_image
     FROM products p
     WHERE p.stock <= 10
     ORDER BY p.stock ASC, p.id ASC
     LIMIT 10'
);
$lowStock = array_map(static function (array $r): array {
    $img = $r['first_color_image'] ?: $r['fallback_image'];
    return [
        'id' => (int) $r['id'],
        'name' => (string) $r['name'],
        'stock' => (int) $r['stock'],
        'price' => (float) $r['price'],
        'image_url' => buildImageUrl($img),
    ];
}, $lowStockStmt->fetchAll());

// Live customer cart activity so seller detects add-to-cart actions immediately
$cartActivityStmt = $pdo->query(
    'SELECT
        ci.id,
        ci.product_id,
        ci.size,
        ci.quantity,
        ci.created_at,
        u.full_name AS customer_name,
        u.phone AS customer_phone,
        p.name AS product_name,
        p.price,
        p.image AS fallback_image,
        pc.color_name,
        pc.image AS color_image
     FROM cart_items ci
     INNER JOIN users u ON u.id = ci.user_id
     INNER JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_colors pc ON pc.id = ci.color_id
     ORDER BY ci.created_at DESC, ci.id DESC
     LIMIT 15'
);
$recentCartActivity = array_map(static function (array $row): array {
    $img = $row['color_image'] ?: $row['fallback_image'];
    return [
        'id' => (int) $row['id'],
        'product_id' => (int) $row['product_id'],
        'customer_name' => (string) $row['customer_name'],
        'customer_phone' => (string) $row['customer_phone'],
        'product_name' => (string) $row['product_name'],
        'color_name' => (string) ($row['color_name'] ?? 'Default'),
        'size' => (string) $row['size'],
        'quantity' => (int) $row['quantity'],
        'price' => (float) $row['price'],
        'image_url' => buildImageUrl($img),
        'created_at' => (string) $row['created_at'],
    ];
}, $cartActivityStmt->fetchAll());

$unreadNotifStmt = $pdo->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0');
$unreadNotifStmt->execute([$admin['id']]);
$unreadAlerts = (int) $unreadNotifStmt->fetchColumn();

jsonResponse(true, 'Admin dashboard loaded.', [
    'stats' => [
        'total_users' => $totalUsers,
        'total_products' => $totalProducts,
        'total_orders' => $totalOrders,
        'total_revenue' => $totalRevenue,
        'active_cart_items' => $activeCartItemsCount,
    ],
    'orders_by_status' => $ordersByStatus,
    'low_stock_products' => $lowStock,
    'recent_cart_activity' => $recentCartActivity,
    'unread_alerts' => $unreadAlerts,
]);
