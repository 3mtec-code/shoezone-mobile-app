<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST', 'PUT']);
$user = requireAuth();
$body = getJsonBody();

$fullName = trim((string) ($body['full_name'] ?? ''));
$email = strtolower(trim((string) ($body['email'] ?? '')));
$phone = trim((string) ($body['phone'] ?? ''));

$errors = [];
if (strlen($fullName) < 2) {
    $errors['full_name'] = 'Full name must be at least 2 characters.';
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if (!preg_match('/^\+?[0-9]{9,13}$/', $phone)) {
    $errors['phone'] = 'Phone number must be 9 to 13 digits.';
}

if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
$check = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1');
$check->execute([$email, $user['id']]);
if ($check->fetch()) {
    jsonResponse(false, 'This email is already used by another account.', null, [
        'email' => 'Email already in use.',
    ], 422);
}

$stmt = $pdo->prepare('UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ?');
$stmt->execute([$fullName, $email, $phone, $user['id']]);

$updatedStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$updatedStmt->execute([$user['id']]);
$updated = $updatedStmt->fetch();

jsonResponse(true, 'Profile updated successfully.', [
    'user' => formatUserRow($updated),
]);
