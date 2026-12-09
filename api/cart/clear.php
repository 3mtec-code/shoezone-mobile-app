<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'DELETE']);
$user = requireAuth();

$pdo = getDbConnection();
$pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);

jsonResponse(true, 'Cart cleared.', null);
