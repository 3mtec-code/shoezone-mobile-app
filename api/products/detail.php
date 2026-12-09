<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$id = (int) ($_GET['id'] ?? 0);

if ($id <= 0) {
    jsonResponse(false, 'Product ID is required.', null, [], 400);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare(
    'SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?
     LIMIT 1'
);
$stmt->execute([$id]);
$product = $stmt->fetch();

if (!$product) {
    jsonResponse(false, 'Product not found.', null, [], 404);
}

// Fetch colors
$colorStmt = $pdo->prepare(
    'SELECT id, product_id, color_name, color_hex, image
     FROM product_colors
     WHERE product_id = ?
     ORDER BY id ASC'
);
$colorStmt->execute([$id]);
$colors = array_map(static function (array $c): array {
    return [
        'id' => (int) $c['id'],
        'product_id' => (int) $c['product_id'],
        'color_name' => (string) $c['color_name'],
        'color_hex' => (string) $c['color_hex'],
        'image' => (string) $c['image'],
        'image_url' => buildImageUrl((string) $c['image']),
    ];
}, $colorStmt->fetchAll());

// Fetch reviews
$revStmt = $pdo->prepare(
    'SELECT r.id, r.user_id, r.product_id, r.rating, r.comment, r.created_at, u.full_name AS user_name
     FROM reviews r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ?
     ORDER BY r.created_at DESC'
);
$revStmt->execute([$id]);
$reviews = array_map(static function (array $r): array {
    return [
        'id' => (int) $r['id'],
        'user_id' => (int) $r['user_id'],
        'user_name' => (string) $r['user_name'],
        'product_id' => (int) $r['product_id'],
        'rating' => (int) $r['rating'],
        'comment' => (string) $r['comment'],
        'verified_purchase' => true,
        'created_at' => (string) $r['created_at'],
    ];
}, $revStmt->fetchAll());

$reviewCount = count($reviews);
$avgRating = 0.0;
$breakdown = ['5' => 0, '4' => 0, '3' => 0, '2' => 0, '1' => 0];
if ($reviewCount > 0) {
    $sum = array_sum(array_column($reviews, 'rating'));
    $avgRating = round($sum / $reviewCount, 1);
    foreach ($reviews as $rv) {
        $k = (string) min(5, max(1, (int) $rv['rating']));
        $breakdown[$k]++;
    }
}

$sizesRaw = array_filter(array_map('trim', explode(',', (string) $product['sizes'])));
$primaryImage = !empty($colors) ? $colors[0]['image_url'] : buildImageUrl($product['image']);

jsonResponse(true, 'Product details loaded.', [
    'id' => (int) $product['id'],
    'category_id' => (int) $product['category_id'],
    'category_name' => (string) ($product['category_name'] ?? ''),
    'name' => (string) $product['name'],
    'subtitle' => (string) $product['subtitle'],
    'brand' => (string) $product['brand'],
    'gender' => (string) $product['gender'],
    'type' => (string) $product['type'],
    'description' => (string) $product['description'],
    'price' => (float) $product['price'],
    'stock' => (int) $product['stock'],
    'sizes' => array_values($sizesRaw),
    'is_popular' => (int) $product['is_popular'] === 1,
    'is_new' => (int) $product['is_new'] === 1,
    'image_url' => $primaryImage,
    'colors' => $colors,
    'reviews' => $reviews,
    'rating' => $avgRating,
    'review_count' => $reviewCount,
    'rating_breakdown' => $breakdown,
    'created_at' => (string) $product['created_at'],
]);
