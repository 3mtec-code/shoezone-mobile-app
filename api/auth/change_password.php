<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
$user = requireAuth();
$body = getJsonBody();

$currentPassword = (string) ($body['current_password'] ?? '');
$newPassword = (string) ($body['new_password'] ?? '');

$errors = [];
if ($currentPassword === '') {
    $errors['current_password'] = 'Current password is required.';
}
if (strlen($newPassword) < 8 || !preg_match('/[A-Za-z]/', $newPassword) || !preg_match('/[0-9]/', $newPassword)) {
    $errors['new_password'] = 'New password must be at least 8 characters with a letter and a number.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$user['id']]);
$row = $stmt->fetch();

if (!$row || !password_verify($currentPassword, (string) $row['password_hash'])) {
    jsonResponse(false, 'Current password is incorrect.', null, [
        'current_password' => 'Current password is incorrect.',
    ], 400);
}

$newHash = password_hash($newPassword, PASSWORD_BCRYPT);
$update = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
$update->execute([$newHash, $user['id']]);

// Revoke any other active sessions for security
$currentToken = getBearerToken();
if ($currentToken !== null) {
    $pdo->prepare('DELETE FROM auth_tokens WHERE user_id = ? AND token != ?')->execute([$user['id'], $currentToken]);
}

jsonResponse(true, 'Password changed successfully.', null);
