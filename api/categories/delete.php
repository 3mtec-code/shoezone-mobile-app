<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'DELETE']);
requireAdmin();

$body = getJsonBody();
$id = (int) ($body['id'] ?? $_GET['id'] ?? 0);

if ($id <= 0) {
    jsonResponse(false, 'Category ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$countStmt = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
$countStmt->execute([$id]);
$usedCount = (int) $countStmt->fetchColumn();

if ($usedCount > 0) {
    jsonResponse(
        false,
        "Cannot delete this category because {$usedCount} product(s) are assigned to it.",
        null,
        [],
        400
    );
}

$stmt = $pdo->prepare('DELETE FROM categories WHERE id = ?');
$stmt->execute([$id]);

if ($stmt->rowCount() === 0) {
    jsonResponse(false, 'Category not found.', null, [], 404);
}

jsonResponse(true, 'Category deleted successfully.', null);
