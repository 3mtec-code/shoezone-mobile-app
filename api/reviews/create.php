<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();

$productId = (int) ($body['product_id'] ?? 0);
$rating = (int) ($body['rating'] ?? 0);
$comment = trim((string) ($body['comment'] ?? ''));

$errors = [];
if ($productId <= 0) {
    $errors['product_id'] = 'Product ID is required.';
}
if ($rating < 1 || $rating > 5) {
    $errors['rating'] = 'Rating must be between 1 and 5 stars.';
}
if (strlen($comment) < 3) {
    $errors['comment'] = 'Please write a short review comment.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();

// Verify user has purchased the product (non-cancelled order)
$purchaseCheck = $pdo->prepare(
    "SELECT oi.id
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     WHERE o.user_id = ? AND oi.product_id = ? AND o.status != 'cancelled'
     LIMIT 1"
);
$purchaseCheck->execute([$user['id'], $productId]);
if (!$purchaseCheck->fetch()) {
    jsonResponse(
        false,
        'You can only review products you have purchased.',
        null,
        ['product_id' => 'Purchase required before reviewing.'],
        403
    );
}

$exist = $pdo->prepare('SELECT id FROM reviews WHERE user_id = ? AND product_id = ? LIMIT 1');
$exist->execute([$user['id'], $productId]);
$row = $exist->fetch();

if ($row) {
    $upd = $pdo->prepare('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?');
    $upd->execute([$rating, $comment, $row['id']]);
    $reviewId = (int) $row['id'];
    $message = 'Your review has been updated.';
} else {
    $ins = $pdo->prepare('INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)');
    $ins->execute([$user['id'], $productId, $rating, $comment]);
    $reviewId = (int) $pdo->lastInsertId();
    $message = 'Thank you for your review!';
}

jsonResponse(true, $message, [
    'id' => $reviewId,
    'user_id' => $user['id'],
    'user_name' => $user['full_name'],
    'product_id' => $productId,
    'rating' => $rating,
    'comment' => $comment,
    'created_at' => date('Y-m-d H:i:s'),
], [], 201);
