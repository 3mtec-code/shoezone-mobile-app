<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
requireAdmin();
$pdo = getDbConnection();

$q = trim((string) ($_GET['q'] ?? ''));
$where = '';
$params = [];

if ($q !== '') {
    $where = 'WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ?';
    $like = '%' . $q . '%';
    $params = [$like, $like, $like];
}

$stmt = $pdo->prepare(
    "SELECT id, full_name, email, phone, role, is_active, created_at
     FROM users
     {$where}
     ORDER BY created_at DESC, id DESC"
);
$stmt->execute($params);

$users = array_map('formatUserRow', $stmt->fetchAll());
jsonResponse(true, 'Users loaded.', $users);
