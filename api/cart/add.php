<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();

$productId = (int) ($body['product_id'] ?? 0);
$colorId = isset($body['color_id']) && $body['color_id'] !== null && $body['color_id'] !== '' ? (int) $body['color_id'] : null;
$size = trim((string) ($body['size'] ?? ''));
$quantity = max(1, (int) ($body['quantity'] ?? 1));

$errors = [];
if ($productId <= 0) {
    $errors['product_id'] = 'Product ID is required.';
}
if ($size === '') {
    $errors['size'] = 'Please select a size.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Please select a valid product and size.', null, $errors, 422);
}

$pdo = getDbConnection();
$prodStmt = $pdo->prepare('SELECT id, name, stock, sizes FROM products WHERE id = ? LIMIT 1');
$prodStmt->execute([$productId]);
$product = $prodStmt->fetch();

if (!$product) {
    jsonResponse(false, 'Product not found.', null, [], 404);
}
if ((int) $product['stock'] <= 0) {
    jsonResponse(false, 'This product is currently out of stock.', null, [], 400);
}

$availableSizes = array_filter(array_map('trim', explode(',', (string) $product['sizes'])));
if (!empty($availableSizes) && !in_array($size, $availableSizes, true)) {
    jsonResponse(false, 'Selected size is not available for this product.', null, ['size' => 'Invalid size.'], 422);
}

// Default to first color if color_id is omitted
$colorName = 'Default';
if ($colorId === null) {
    $cStmt = $pdo->prepare('SELECT id, color_name FROM product_colors WHERE product_id = ? ORDER BY id ASC LIMIT 1');
    $cStmt->execute([$productId]);
    $firstColor = $cStmt->fetch();
    if ($firstColor) {
        $colorId = (int) $firstColor['id'];
        $colorName = (string) $firstColor['color_name'];
    }
} else {
    $cCheck = $pdo->prepare('SELECT id, color_name FROM product_colors WHERE id = ? AND product_id = ? LIMIT 1');
    $cCheck->execute([$colorId, $productId]);
    $colorRow = $cCheck->fetch();
    if (!$colorRow) {
        jsonResponse(false, 'Selected color does not belong to this product.', null, ['color_id' => 'Invalid color.'], 422);
    }
    $colorName = (string) $colorRow['color_name'];
}

// Check if same user + product + color + size exists
if ($colorId === null) {
    $existStmt = $pdo->prepare(
        'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND color_id IS NULL AND size = ? LIMIT 1'
    );
    $existStmt->execute([$user['id'], $productId, $size]);
} else {
    $existStmt = $pdo->prepare(
        'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? AND color_id = ? AND size = ? LIMIT 1'
    );
    $existStmt->execute([$user['id'], $productId, $colorId, $size]);
}
$existing = $existStmt->fetch();

if ($existing) {
    $newQty = (int) $existing['quantity'] + $quantity;
    if ($newQty > (int) $product['stock']) {
        jsonResponse(false, "Only {$product['stock']} item(s) available in stock.", null, [], 400);
    }
    $upd = $pdo->prepare('UPDATE cart_items SET quantity = ? WHERE id = ?');
    $upd->execute([$newQty, $existing['id']]);
    $cartItemId = (int) $existing['id'];
} else {
    if ($quantity > (int) $product['stock']) {
        jsonResponse(false, "Only {$product['stock']} item(s) available in stock.", null, [], 400);
    }
    $ins = $pdo->prepare(
        'INSERT INTO cart_items (user_id, product_id, color_id, size, quantity) VALUES (?, ?, ?, ?, ?)'
    );
    $ins->execute([$user['id'], $productId, $colorId, $size, $quantity]);
    $cartItemId = (int) $pdo->lastInsertId();
}

// Notify seller/admin whenever a customer adds a shoe to cart
if ($user['role'] !== 'admin') {
    notifyAdmins(
        $pdo,
        'Customer Cart Activity',
        "{$user['full_name']} added {$quantity}x {$product['name']} ({$colorName}, Size {$size}) to cart."
    );
}

jsonResponse(true, 'Added to cart.', ['cart_item_id' => $cartItemId], [], 201);
