<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();

$email = trim((string) ($body['email'] ?? ''));
$password = (string) ($body['password'] ?? '');

$errors = [];
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}
if ($password === '') {
    $errors['password'] = 'Password is required.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, (string) $user['password_hash'])) {
    jsonResponse(false, 'Invalid email or password.', null, ['email' => 'Invalid credentials.'], 401);
}

if ((int) $user['is_active'] !== 1) {
    jsonResponse(false, 'Your account has been deactivated. Contact support.', null, [], 403);
}

$token = createAuthToken($pdo, (int) $user['id']);

jsonResponse(true, 'Login successful.', [
    'token' => $token,
    'user' => formatUserRow($user),
]);
