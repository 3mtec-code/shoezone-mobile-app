<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
$admin = requireAdmin();
$body = getJsonBody();

$userId = (int) ($body['user_id'] ?? $body['id'] ?? 0);
if ($userId <= 0) {
    jsonResponse(false, 'User ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$userId]);
$target = $stmt->fetch();

if (!$target) {
    jsonResponse(false, 'User not found.', null, [], 404);
}

$role = isset($body['role']) ? strtolower(trim((string) $body['role'])) : (string) $target['role'];
$isActive = isset($body['is_active']) ? (filter_var($body['is_active'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $target['is_active'];

if (!in_array($role, ['admin', 'customer'], true)) {
    jsonResponse(false, 'Role must be admin or customer.', null, [], 422);
}

if ($userId === (int) $admin['id']) {
    if ($role !== 'admin' || $isActive !== 1) {
        jsonResponse(false, 'You cannot deactivate or demote your own admin account.', null, [], 400);
    }
}

$upd = $pdo->prepare('UPDATE users SET role = ?, is_active = ? WHERE id = ?');
$upd->execute([$role, $isActive, $userId]);

$freshStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$freshStmt->execute([$userId]);
$fresh = $freshStmt->fetch();

jsonResponse(true, 'User updated successfully.', [
    'user' => formatUserRow($fresh),
]);
