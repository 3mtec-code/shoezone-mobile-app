<?php
declare(strict_types=1);

define('UPLOAD_PRODUCTS_DIR', dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'products');
define('MAX_IMAGE_BYTES', 2 * 1024 * 1024); // 2 MB

function ensureUploadDirectory(): void
{
    if (!is_dir(UPLOAD_PRODUCTS_DIR)) {
        mkdir(UPLOAD_PRODUCTS_DIR, 0775, true);
    }
}

/**
 * Validates and saves an uploaded product image file.
 * Accepts jpg, jpeg, png, webp up to 2 MB.
 */
function saveUploadedProductImage(array $fileInfo): array
{
    if (($fileInfo['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'error' => 'Image upload failed (code ' . ($fileInfo['error'] ?? -1) . ').'];
    }

    $size = (int) ($fileInfo['size'] ?? 0);
    if ($size <= 0 || $size > MAX_IMAGE_BYTES) {
        return ['ok' => false, 'error' => 'Each image must be under 2 MB.'];
    }

    $tmpName = (string) ($fileInfo['tmp_name'] ?? '');
    $origName = (string) ($fileInfo['name'] ?? '');
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    $allowedExts = ['jpg', 'jpeg', 'png', 'webp'];

    if (!in_array($ext, $allowedExts, true)) {
        return ['ok' => false, 'error' => 'Only JPG, PNG, and WEBP images are allowed.'];
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpName);
    $allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!in_array($mime, $allowedMimes, true)) {
        return ['ok' => false, 'error' => 'Invalid image file type.'];
    }

    ensureUploadDirectory();
    $uniqueName = 'shoe_' . date('Ymd_His') . '_' . bin2hex(random_bytes(5)) . '.' . $ext;
    $dest = UPLOAD_PRODUCTS_DIR . DIRECTORY_SEPARATOR . $uniqueName;

    if (!move_uploaded_file($tmpName, $dest)) {
        return ['ok' => false, 'error' => 'Could not save uploaded image to disk.'];
    }

    return ['ok' => true, 'filename' => $uniqueName];
}

function deleteProductImageFile(?string $filename): void
{
    if ($filename === null || trim($filename) === '') {
        return;
    }
    $safeName = basename($filename);
    $path = UPLOAD_PRODUCTS_DIR . DIRECTORY_SEPARATOR . $safeName;
    if (is_file($path)) {
        @unlink($path);
    }
}
