<?php
declare(strict_types=1);

define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_FALLBACK_PORT', '3307');
define('DB_NAME', 'shoezone');
define('DB_USER', 'root');
define('DB_PASS', '');

function bootstrapShoezoneDatabase(string $port): bool
{
    $baseSqlFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database.sql';
    $patchSqlFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'patch_colors.sql';

    if (!is_file($baseSqlFile) || !is_file($patchSqlFile)) {
        return false;
    }

    try {
        $dsn = sprintf('mysql:host=%s;port=%s;charset=utf8mb4', DB_HOST, $port);
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => true,
        ]);

        $baseSql = file_get_contents($baseSqlFile);
        $patchSql = file_get_contents($patchSqlFile);
        if ($baseSql === false || $patchSql === false) {
            return false;
        }

        $pdo->exec($baseSql);
        $pdo->exec($patchSql);
        return true;
    } catch (Throwable $e) {
        return false;
    }
}

function getDbConnection(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $ports = [DB_PORT, DB_FALLBACK_PORT];
    $lastError = null;

    foreach ($ports as $port) {
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            DB_HOST,
            $port,
            DB_NAME
        );
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            return $pdo;
        } catch (PDOException $e) {
            $lastError = $e;
            // Error 1049: Unknown database 'shoezone' -> auto-import database.sql + patch_colors.sql
            if (str_contains($e->getMessage(), '1049') && bootstrapShoezoneDatabase($port)) {
                try {
                    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                        PDO::ATTR_EMULATE_PREPARES => false,
                    ]);
                    return $pdo;
                } catch (PDOException $retryErr) {
                    $lastError = $retryErr;
                }
            }
        }
    }

    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed. Please ensure MySQL/MariaDB is running and shoezone database is imported.',
        'data' => null,
        'errors' => (object) [],
    ]);
    exit;
}
