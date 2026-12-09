<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();
$email = strtolower(trim((string) ($body['email'] ?? '')));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    jsonResponse(false, 'Please enter a valid email address.', null, ['email' => 'Invalid email.'], 422);
}

$pdo = getDbConnection();
$stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user) {
    jsonResponse(false, 'No account found with that email address.', null, ['email' => 'Account not found.'], 404);
}

// Invalidate previous codes for this email
$pdo->prepare('UPDATE password_resets SET used = 1 WHERE email = ?')->execute([$email]);

$code = (string) random_int(100000, 999999);
$expiresAt = date('Y-m-d H:i:s', strtotime('+15 minutes'));
$ins = $pdo->prepare('INSERT INTO password_resets (email, code, expires_at, used) VALUES (?, ?, ?, 0)');
$ins->execute([$email, $code, $expiresAt]);

jsonResponse(true, 'Reset code generated. Use this demo code to reset your password.', [
    'email' => $email,
    'demo_code' => $code,
]);
