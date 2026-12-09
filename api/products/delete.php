<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/upload.php';

requireMethod(['POST', 'DELETE']);
requireAdmin();

$body = getJsonBody();
$id = (int) ($body['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    jsonResponse(false, 'Product ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$imgStmt = $pdo->prepare('SELECT image FROM product_colors WHERE product_id = ?');
$imgStmt->execute([$id]);
$colorImages = $imgStmt->fetchAll(PDO::FETCH_COLUMN);

$del = $pdo->prepare('DELETE FROM products WHERE id = ?');
$del->execute([$id]);

if ($del->rowCount() === 0) {
    jsonResponse(false, 'Product not found.', null, [], 404);
}

// Clean up uploaded images with prefix shoe_ (keep seeded placeholder images if needed, or clean safely)
foreach ($colorImages as $img) {
    if (is_string($img) && str_starts_with($img, 'shoe_')) {
        deleteProductImageFile($img);
    }
}

jsonResponse(true, 'Product deleted successfully.', null);
