<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();
$pdo = getDbConnection();

$stmt = $pdo->prepare(
    'SELECT
        p.id,
        p.category_id,
        c.name AS category_name,
        p.name,
        p.subtitle,
        p.brand,
        p.gender,
        p.type,
        p.price,
        p.stock,
        p.sizes,
        p.is_popular,
        p.is_new,
        p.image AS fallback_image,
        (SELECT pc.image FROM product_colors pc WHERE pc.product_id = p.id ORDER BY pc.id ASC LIMIT 1) AS first_color_image,
        (SELECT pc.id FROM product_colors pc WHERE pc.product_id = p.id ORDER BY pc.id ASC LIMIT 1) AS default_color_id,
        (SELECT COUNT(*) FROM product_colors pc WHERE pc.product_id = p.id) AS colors_count,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id), 0) AS rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count
     FROM wishlist w
     INNER JOIN products p ON p.id = w.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC'
);
$stmt->execute([$user['id']]);
$rows = $stmt->fetchAll();

$items = [];
$ids = [];

foreach ($rows as $row) {
    $img = $row['first_color_image'] ?: $row['fallback_image'];
    $sizesRaw = array_filter(array_map('trim', explode(',', (string) $row['sizes'])));
    $pid = (int) $row['id'];
    $ids[] = $pid;
    $items[] = [
        'id' => $pid,
        'category_id' => (int) $row['category_id'],
        'category_name' => (string) ($row['category_name'] ?? ''),
        'name' => (string) $row['name'],
        'subtitle' => (string) $row['subtitle'],
        'brand' => (string) $row['brand'],
        'gender' => (string) $row['gender'],
        'type' => (string) $row['type'],
        'price' => (float) $row['price'],
        'stock' => (int) $row['stock'],
        'sizes' => array_values($sizesRaw),
        'is_popular' => (int) $row['is_popular'] === 1,
        'is_new' => (int) $row['is_new'] === 1,
        'image_url' => buildImageUrl($img),
        'default_color_id' => $row['default_color_id'] !== null ? (int) $row['default_color_id'] : null,
        'colors_count' => (int) $row['colors_count'],
        'rating' => (float) $row['rating'],
        'review_count' => (int) $row['review_count'],
    ];
}

jsonResponse(true, 'Wishlist loaded.', [
    'items' => $items,
    'ids' => $ids,
]);
