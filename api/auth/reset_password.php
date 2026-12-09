<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();

$email = strtolower(trim((string) ($body['email'] ?? '')));
$code = trim((string) ($body['code'] ?? ''));
$newPassword = (string) ($body['new_password'] ?? '');

$errors = [];
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if (!preg_match('/^[0-9]{6}$/', $code)) {
    $errors['code'] = 'Reset code must be 6 digits.';
}
if (strlen($newPassword) < 8 || !preg_match('/[A-Za-z]/', $newPassword) || !preg_match('/[0-9]/', $newPassword)) {
    $errors['new_password'] = 'Password must be at least 8 characters with a letter and a number.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare(
    'SELECT id FROM password_resets
     WHERE email = ? AND code = ? AND used = 0 AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1'
);
$stmt->execute([$email, $code]);
$resetRow = $stmt->fetch();

if (!$resetRow) {
    jsonResponse(false, 'Invalid or expired reset code.', null, ['code' => 'Invalid or expired code.'], 400);
}

$hash = password_hash($newPassword, PASSWORD_BCRYPT);
$pdo->prepare('UPDATE users SET password_hash = ? WHERE email = ?')->execute([$hash, $email]);
$pdo->prepare('UPDATE password_resets SET used = 1 WHERE id = ?')->execute([$resetRow['id']]);
$pdo->prepare('DELETE FROM auth_tokens WHERE user_id IN (SELECT id FROM users WHERE email = ?)')->execute([$email]);

jsonResponse(true, 'Password has been reset successfully. You can now log in.', null);
