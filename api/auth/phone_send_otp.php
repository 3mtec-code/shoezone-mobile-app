<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$body = getJsonBody();
$phone = trim((string) ($body['phone'] ?? ''));

if (!preg_match('/^\+?[0-9]{9,13}$/', $phone)) {
    jsonResponse(false, 'Phone number must be 9 to 13 digits.', null, [
        'phone' => 'Phone number must be 9 to 13 digits.',
    ], 422);
}

$key = 'phone:' . $phone;
$pdo = getDbConnection();
$pdo->prepare('UPDATE password_resets SET used = 1 WHERE email = ?')->execute([$key]);

$code = (string) random_int(100000, 999999);
$expiresAt = date('Y-m-d H:i:s', strtotime('+10 minutes'));
$ins = $pdo->prepare('INSERT INTO password_resets (email, code, expires_at, used) VALUES (?, ?, ?, 0)');
$ins->execute([$key, $code, $expiresAt]);

jsonResponse(true, 'Verification code sent.', [
    'phone' => $phone,
    'demo_code' => $code,
]);
