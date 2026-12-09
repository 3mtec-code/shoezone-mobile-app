<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';

function getBearerToken(): ?string
{
    $headers = [];
    if (function_exists('apache_request_headers')) {
        $apacheHeaders = apache_request_headers();
        if (is_array($apacheHeaders)) {
            $headers = array_change_key_case($apacheHeaders, CASE_LOWER);
        }
    }

    $authHeader = $headers['authorization']
        ?? $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    if (preg_match('/Bearer\s+([A-Za-z0-9\-_]+)/i', (string) $authHeader, $matches)) {
        return $matches[1];
    }

    return null;
}

function createAuthToken(PDO $pdo, int $userId): string
{
    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', strtotime('+30 days'));
    $stmt = $pdo->prepare('INSERT INTO auth_tokens (user_id, token, expires_at) VALUES (?, ?, ?)');
    $stmt->execute([$userId, $token, $expiresAt]);
    return $token;
}

function getAuthenticatedUser(): ?array
{
    $token = getBearerToken();
    if ($token === null) {
        return null;
    }

    $pdo = getDbConnection();
    $stmt = $pdo->prepare(
        'SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at
         FROM auth_tokens t
         INNER JOIN users u ON u.id = t.user_id
         WHERE t.token = ? AND t.expires_at > NOW()
         LIMIT 1'
    );
    $stmt->execute([$token]);
    $user = $stmt->fetch();

    if (!$user || (int) $user['is_active'] !== 1) {
        return null;
    }

    $user['id'] = (int) $user['id'];
    $user['is_active'] = (int) $user['is_active'];
    return $user;
}

function requireAuth(): array
{
    $user = getAuthenticatedUser();
    if ($user === null) {
        jsonResponse(false, 'Unauthorized. Please log in again.', null, [], 401);
    }
    return $user;
}

function requireAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        jsonResponse(false, 'You do not have permission to do this.', null, [], 403);
    }
    return $user;
}

function formatUserRow(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'full_name' => (string) $user['full_name'],
        'email' => (string) $user['email'],
        'phone' => (string) $user['phone'],
        'role' => (string) $user['role'],
        'is_active' => (int) ($user['is_active'] ?? 1) === 1,
        'created_at' => (string) ($user['created_at'] ?? ''),
    ];
}

function notifyAdmins(PDO $pdo, string $title, string $message): void
{
    $admins = $pdo->query("SELECT id FROM users WHERE role = 'admin' AND is_active = 1")->fetchAll(PDO::FETCH_COLUMN);
    if (empty($admins)) {
        return;
    }
    $stmt = $pdo->prepare('INSERT INTO notifications (user_id, title, message, is_read) VALUES (?, ?, ?, 0)');
    foreach ($admins as $adminId) {
        $stmt->execute([(int) $adminId, $title, $message]);
    }
}

function ensureOrderLocationColumns(PDO $pdo): void
{
    $colCheck = $pdo->query("SHOW COLUMNS FROM orders LIKE 'latitude'")->fetch();
    if (!$colCheck) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN latitude DECIMAL(10, 7) DEFAULT NULL AFTER phone, ADD COLUMN longitude DECIMAL(10, 7) DEFAULT NULL AFTER latitude');
    }

    $payCheck = $pdo->query("SHOW COLUMNS FROM orders LIKE 'payment_status'")->fetch();
    if (!$payCheck) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN payment_status ENUM('unpaid','pending_verification','paid','refunded') NOT NULL DEFAULT 'unpaid' AFTER payment_method, ADD COLUMN transaction_ref VARCHAR(100) DEFAULT NULL AFTER payment_status");
    }
}
