<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$pdo = getDbConnection();

$stmt = $pdo->query(
    'SELECT c.id, c.name, c.created_at, COUNT(p.id) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id, c.name, c.created_at
     ORDER BY c.name ASC'
);

$categories = array_map(static function (array $row): array {
    return [
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'product_count' => (int) $row['product_count'],
        'created_at' => (string) $row['created_at'],
    ];
}, $stmt->fetchAll());

jsonResponse(true, 'Categories loaded.', $categories);
