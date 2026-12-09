<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$pdo = getDbConnection();

$stmt = $pdo->prepare(
    'SELECT
        ci.id,
        ci.product_id,
        ci.color_id,
        ci.size,
        ci.quantity,
        p.name AS product_name,
        p.subtitle AS product_subtitle,
        p.price,
        p.stock,
        p.image AS fallback_image,
        pc.color_name,
        pc.color_hex,
        pc.image AS color_image
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_colors pc ON pc.id = ci.color_id
     WHERE ci.user_id = ?
     ORDER BY ci.created_at DESC, ci.id DESC'
);
$stmt->execute([$user['id']]);
$rows = $stmt->fetchAll();

$items = [];
$subtotal = 0.0;
$count = 0;

foreach ($rows as $row) {
    $unitPrice = (float) $row['price'];
    $qty = (int) $row['quantity'];
    $liveStock = (int) $row['stock'];
    $lineTotal = $unitPrice * $qty;
    $subtotal += $lineTotal;
    $count += $qty;

    $stockWarning = null;
    if ($liveStock <= 0) {
        $stockWarning = 'out_of_stock';
    } elseif ($qty > $liveStock) {
        $stockWarning = 'low_stock';
    }

    $img = $row['color_image'] ?: $row['fallback_image'];
    $items[] = [
        'id' => (int) $row['id'],
        'product_id' => (int) $row['product_id'],
        'color_id' => $row['color_id'] !== null ? (int) $row['color_id'] : null,
        'color_name' => (string) ($row['color_name'] ?? 'Default'),
        'color_hex' => (string) ($row['color_hex'] ?? '#0F4D3A'),
        'size' => (string) $row['size'],
        'quantity' => $qty,
        'product_name' => (string) $row['product_name'],
        'product_subtitle' => (string) $row['product_subtitle'],
        'unit_price' => $unitPrice,
        'line_total' => $lineTotal,
        'stock' => $liveStock,
        'is_available' => $liveStock > 0 && $qty <= $liveStock,
        'stock_warning' => $stockWarning,
        'image_url' => buildImageUrl($img),
    ];
}

$deliveryFee = $count > 0 ? 150.0 : 0.0;
$total = $subtotal + $deliveryFee;

jsonResponse(true, 'Cart loaded.', [
    'items' => $items,
    'subtotal' => $subtotal,
    'delivery_fee' => $deliveryFee,
    'total' => $total,
    'count' => $count,
]);
