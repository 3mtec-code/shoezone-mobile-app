<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
requireAdmin();

$body = getJsonBody();
$id = (int) ($body['id'] ?? 0);
$name = trim((string) ($body['name'] ?? ''));

if ($id <= 0) {
    jsonResponse(false, 'Category ID is required.', null, ['id' => 'Invalid category ID.'], 422);
}
if (strlen($name) < 2) {
    jsonResponse(false, 'Category name must be at least 2 characters.', null, [
        'name' => 'Category name is too short.',
    ], 422);
}

$pdo = getDbConnection();
$check = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ? LIMIT 1');
$check->execute([$name, $id]);
if ($check->fetch()) {
    jsonResponse(false, 'Another category with this name already exists.', null, [
        'name' => 'Duplicate category.',
    ], 422);
}

$stmt = $pdo->prepare('UPDATE categories SET name = ? WHERE id = ?');
$stmt->execute([$name, $id]);

jsonResponse(true, 'Category updated successfully.', [
    'id' => $id,
    'name' => $name,
]);
