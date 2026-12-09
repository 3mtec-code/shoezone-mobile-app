<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();

$phone = trim((string) ($body['phone'] ?? ''));
$code = trim((string) ($body['code'] ?? ''));
$fullName = trim((string) ($body['full_name'] ?? ''));

$errors = [];
if (!preg_match('/^\+?[0-9]{9,13}$/', $phone)) {
    $errors['phone'] = 'Phone number must be 9 to 13 digits.';
}
if (!preg_match('/^[0-9]{6}$/', $code)) {
    $errors['code'] = 'Verification code must be 6 digits.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$key = 'phone:' . $phone;
$pdo = getDbConnection();
$otpStmt = $pdo->prepare(
    'SELECT id FROM password_resets
     WHERE email = ? AND code = ? AND used = 0 AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1'
);
$otpStmt->execute([$key, $code]);
$otpRow = $otpStmt->fetch();

if (!$otpRow) {
    jsonResponse(false, 'Invalid or expired verification code.', null, [
        'code' => 'Invalid or expired code.',
    ], 400);
}

$pdo->prepare('UPDATE password_resets SET used = 1 WHERE id = ?')->execute([$otpRow['id']]);

$uStmt = $pdo->prepare('SELECT * FROM users WHERE phone = ? LIMIT 1');
$uStmt->execute([$phone]);
$user = $uStmt->fetch();

if ($user) {
    if ($user['role'] === 'admin') {
        jsonResponse(false, 'Admin accounts must sign in with email and password.', null, [], 403);
    }
    if ((int) $user['is_active'] !== 1) {
        jsonResponse(false, 'Your account has been deactivated. Contact support.', null, [], 403);
    }
} else {
    $digits = preg_replace('/[^0-9]/', '', $phone) ?: (string) time();
    $syntheticEmail = "phone_{$digits}@shoezone.local";
    $nameToUse = $fullName !== '' ? $fullName : 'ShoeZone Customer';
    $randomPass = password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT);

    $ins = $pdo->prepare(
        'INSERT INTO users (full_name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    $ins->execute([$nameToUse, $syntheticEmail, $phone, $randomPass, 'customer']);
    $userId = (int) $pdo->lastInsertId();

    $newStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $newStmt->execute([$userId]);
    $user = $newStmt->fetch();
}

$token = createAuthToken($pdo, (int) $user['id']);

jsonResponse(true, 'Signed in with phone.', [
    'token' => $token,
    'user' => formatUserRow($user),
]);
