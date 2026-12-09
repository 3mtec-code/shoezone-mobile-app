<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();

$fullName = trim((string) ($body['full_name'] ?? ''));
$email = strtolower(trim((string) ($body['email'] ?? '')));
$phone = trim((string) ($body['phone'] ?? ''));
$password = (string) ($body['password'] ?? '');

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
if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
    $errors['password'] = 'Password must be at least 8 characters and include a letter and a number.';
}

if (!empty($errors)) {
    jsonResponse(false, 'Please fix the highlighted errors.', null, $errors, 422);
}

$pdo = getDbConnection();
$check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$check->execute([$email]);
if ($check->fetch()) {
    jsonResponse(false, 'An account with this email already exists.', null, [
        'email' => 'This email is already registered.',
    ], 422);
}

$hash = password_hash($password, PASSWORD_BCRYPT);
$stmt = $pdo->prepare(
    'INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)'
);
$stmt->execute([$fullName, $email, $phone, $hash, 'customer']);
$userId = (int) $pdo->lastInsertId();

$userStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$userStmt->execute([$userId]);
$user = $userStmt->fetch();

jsonResponse(true, 'Account created successfully. Please log in.', [
    'user' => formatUserRow($user),
], [], 201);
