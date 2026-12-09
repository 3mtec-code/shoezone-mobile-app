<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
requireAdmin();

$body = getJsonBody();
$name = trim((string) ($body['name'] ?? ''));

if (strlen($name) < 2) {
    jsonResponse(false, 'Category name must be at least 2 characters.', null, [
        'name' => 'Category name is too short.',
    ], 422);
}

$pdo = getDbConnection();
$check = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1');
$check->execute([$name]);
if ($check->fetch()) {
    jsonResponse(false, 'This category already exists.', null, ['name' => 'Duplicate category.'], 422);
}

$stmt = $pdo->prepare('INSERT INTO categories (name) VALUES (?)');
$stmt->execute([$name]);
$id = (int) $pdo->lastInsertId();

jsonResponse(true, 'Category created successfully.', [
    'id' => $id,
    'name' => $name,
    'product_count' => 0,
], [], 201);
