<?php
declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function jsonResponse(
    bool $success,
    string $message,
    $data = null,
    array $errors = [],
    int $statusCode = 200
): void {
    http_response_code($statusCode);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data,
        'errors' => empty($errors) ? (object) [] : $errors,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
        return $decoded;
    }
    return $_POST;
}

function requireMethod(array $allowedMethods): void
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, $allowedMethods, true)) {
        jsonResponse(false, 'Method not allowed.', null, [], 405);
    }
}

function getUploadsBaseUrl(): string
{
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    // SCRIPT_NAME looks like /shoezone/api/products/list.php -> extract prefix before /api/
    $apiPos = strpos($scriptName, '/api/');
    $basePath = $apiPos !== false ? substr($scriptName, 0, $apiPos) : '/shoezone';
    return $scheme . '://' . $host . $basePath . '/uploads/products/';
}

function buildImageUrl(?string $filename): ?string
{
    if ($filename === null || trim($filename) === '') {
        return null;
    }
    if (preg_match('/^https?:\/\//i', $filename)) {
        return $filename;
    }
    return getUploadsBaseUrl() . ltrim($filename, '/');
}
