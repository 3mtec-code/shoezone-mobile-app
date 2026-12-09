<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();

$email = strtolower(trim((string) ($body['email'] ?? '')));
$fullName = trim((string) ($body['full_name'] ?? ''));

$errors = [];
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid Google email address.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if ($user) {
    if ($user['role'] === 'admin') {
        jsonResponse(false, 'Admin accounts must sign in with email and password.', null, [], 403);
    }
    if ((int) $user['is_active'] !== 1) {
        jsonResponse(false, 'Your account has been deactivated. Contact support.', null, [], 403);
    }
} else {
    $nameToUse = $fullName !== '' ? $fullName : ucfirst(explode('@', $email)[0]);
    $randomPass = password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT);
    $ins = $pdo->prepare(
        'INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    $ins->execute([$nameToUse, $email, '+251900000000', $randomPass, 'customer']);
    $userId = (int) $pdo->lastInsertId();

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $uStmt->execute([$userId]);
    $user = $uStmt->fetch();
}

$token = createAuthToken($pdo, (int) $user['id']);

jsonResponse(true, 'Signed in with Google.', [
    'token' => $token,
    'user' => formatUserRow($user),
]);
