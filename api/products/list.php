<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$pdo = getDbConnection();

$filter = strtolower(trim((string) ($_GET['filter'] ?? '')));
$q = trim((string) ($_GET['q'] ?? ''));
$categoryId = (int) ($_GET['category_id'] ?? 0);
$minPrice = isset($_GET['min_price']) && $_GET['min_price'] !== '' ? (float) $_GET['min_price'] : null;
$maxPrice = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? (float) $_GET['max_price'] : null;
$sort = strtolower(trim((string) ($_GET['sort'] ?? 'newest')));
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(50, max(1, (int) ($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;

$where = [];
$params = [];

if ($filter === 'popular') {
    $where[] = 'p.is_popular = 1';
} elseif ($filter === 'men') {
    $where[] = "(p.gender = 'men' OR p.gender = 'unisex')";
} elseif ($filter === 'women') {
    $where[] = "(p.gender = 'women' OR p.gender = 'unisex')";
} elseif ($filter === 'trail') {
    $where[] = "(LOWER(p.type) = 'trail' OR LOWER(c.name) = 'trail')";
} elseif ($filter === 'new') {
    $where[] = 'p.is_new = 1';
}

if ($q !== '') {
    $where[] = '(p.name LIKE ? OR p.subtitle LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)';
    $like = '%' . $q . '%';
    array_push($params, $like, $like, $like, $like);
}

if ($categoryId > 0) {
    $where[] = 'p.category_id = ?';
    $params[] = $categoryId;
}

if ($minPrice !== null) {
    $where[] = 'p.price >= ?';
    $params[] = $minPrice;
}

if ($maxPrice !== null) {
    $where[] = 'p.price <= ?';
    $params[] = $maxPrice;
}

$whereSql = empty($where) ? '' : 'WHERE ' . implode(' AND ', $where);

$orderSql = 'ORDER BY p.created_at DESC, p.id DESC';
if ($sort === 'price_asc') {
    $orderSql = 'ORDER BY p.price ASC, p.id DESC';
} elseif ($sort === 'price_desc') {
    $orderSql = 'ORDER BY p.price DESC, p.id DESC';
} elseif ($sort === 'popular') {
    $orderSql = 'ORDER BY p.is_popular DESC, rating DESC, p.id DESC';
}

$countSql = "SELECT COUNT(*) FROM products p LEFT JOIN categories c ON c.id = p.category_id {$whereSql}";
$countStmt = $pdo->prepare($countSql);
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$sql = "
    SELECT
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
        p.created_at,
        (SELECT pc.image FROM product_colors pc WHERE pc.product_id = p.id ORDER BY pc.id ASC LIMIT 1) AS first_color_image,
        (SELECT pc.id FROM product_colors pc WHERE pc.product_id = p.id ORDER BY pc.id ASC LIMIT 1) AS default_color_id,
        (SELECT COUNT(*) FROM product_colors pc WHERE pc.product_id = p.id) AS colors_count,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id), 0) AS rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    {$whereSql}
    {$orderSql}
    LIMIT {$limit} OFFSET {$offset}
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$items = array_map(static function (array $row): array {
    $img = $row['first_color_image'] ?: $row['fallback_image'];
    $sizesRaw = array_filter(array_map('trim', explode(',', (string) $row['sizes'])));
    return [
        'id' => (int) $row['id'],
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
}, $rows);

jsonResponse(true, 'Products loaded.', [
    'items' => $items,
    'pagination' => [
        'page' => $page,
        'limit' => $limit,
        'total' => $total,
        'total_pages' => max(1, (int) ceil($total / $limit)),
    ],
]);
