<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/upload.php';

requireMethod(['POST']);
requireAdmin();

$name = trim((string) ($_POST['name'] ?? ''));
$subtitle = trim((string) ($_POST['subtitle'] ?? ''));
$brand = trim((string) ($_POST['brand'] ?? 'ShoeZone'));
$categoryId = (int) ($_POST['category_id'] ?? 0);
$gender = strtolower(trim((string) ($_POST['gender'] ?? 'unisex')));
$type = strtolower(trim((string) ($_POST['type'] ?? 'running')));
$description = trim((string) ($_POST['description'] ?? ''));
$price = (float) ($_POST['price'] ?? 0);
$stock = (int) ($_POST['stock'] ?? -1);
$sizes = trim((string) ($_POST['sizes'] ?? ''));
$isPopular = filter_var($_POST['is_popular'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
$isNew = filter_var($_POST['is_new'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;

$errors = [];
if (strlen($name) < 2) {
    $errors['name'] = 'Product name is required.';
}
if (strlen($subtitle) < 2) {
    $errors['subtitle'] = 'Product subtitle is required.';
}
if ($categoryId <= 0) {
    $errors['category_id'] = 'Please select a category.';
}
if (!in_array($gender, ['men', 'women', 'unisex'], true)) {
    $errors['gender'] = 'Gender must be men, women, or unisex.';
}
if (strlen($description) < 5) {
    $errors['description'] = 'Description must be at least 5 characters.';
}
if ($price <= 0) {
    $errors['price'] = 'Price must be greater than 0.';
}
if ($stock < 0) {
    $errors['stock'] = 'Stock cannot be negative.';
}
if ($sizes === '') {
    $errors['sizes'] = 'Please provide at least one size.';
}

$colorsInput = $_POST['colors'] ?? [];
$colorFiles = $_FILES['colors'] ?? null;

if (!is_array($colorsInput) || count($colorsInput) === 0) {
    $errors['colors'] = 'Please add at least one product color with an image.';
}

if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$savedColors = [];
foreach ($colorsInput as $idx => $colorMeta) {
    $cName = trim((string) ($colorMeta['name'] ?? ''));
    $cHex = trim((string) ($colorMeta['hex'] ?? '#0F4D3A'));

    if ($cName === '') {
        jsonResponse(false, "Color #" . ($idx + 1) . " name is required.", null, ['colors' => 'Missing color name.'], 422);
    }

    // Extract multipart file from $_FILES['colors']['tmp_name'][$idx]['image']
    $fileEntry = null;
    if (
        is_array($colorFiles) &&
        isset($colorFiles['name'][$idx]['image']) &&
        $colorFiles['error'][$idx]['image'] !== UPLOAD_ERR_NO_FILE
    ) {
        $fileEntry = [
            'name' => $colorFiles['name'][$idx]['image'],
            'type' => $colorFiles['type'][$idx]['image'],
            'tmp_name' => $colorFiles['tmp_name'][$idx]['image'],
            'error' => $colorFiles['error'][$idx]['image'],
            'size' => $colorFiles['size'][$idx]['image'],
        ];
    }

    if ($fileEntry === null) {
        foreach ($savedColors as $sc) {
            deleteProductImageFile($sc['image']);
        }
        jsonResponse(false, "Image is required for color '{$cName}'.", null, ['colors' => 'Color image missing.'], 422);
    }

    $uploadResult = saveUploadedProductImage($fileEntry);
    if (!$uploadResult['ok']) {
        foreach ($savedColors as $sc) {
            deleteProductImageFile($sc['image']);
        }
        jsonResponse(false, $uploadResult['error'], null, ['colors' => $uploadResult['error']], 422);
    }

    $savedColors[] = [
        'name' => $cName,
        'hex' => $cHex,
        'image' => $uploadResult['filename'],
    ];
}

$pdo = getDbConnection();
try {
    $pdo->beginTransaction();

    $firstImage = $savedColors[0]['image'];
    $stmt = $pdo->prepare(
        'INSERT INTO products
         (category_id, name, subtitle, brand, gender, type, description, price, stock, sizes, is_popular, is_new, image)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $categoryId,
        $name,
        $subtitle,
        $brand !== '' ? $brand : 'ShoeZone',
        $gender,
        $type !== '' ? $type : 'running',
        $description,
        $price,
        $stock,
        $sizes,
        $isPopular,
        $isNew,
        $firstImage,
    ]);
    $productId = (int) $pdo->lastInsertId();

    $colorStmt = $pdo->prepare(
        'INSERT INTO product_colors (product_id, color_name, color_hex, image) VALUES (?, ?, ?, ?)'
    );
    foreach ($savedColors as $sc) {
        $colorStmt->execute([$productId, $sc['name'], $sc['hex'], $sc['image']]);
    }

    $pdo->commit();

    jsonResponse(true, 'Product created successfully.', [
        'id' => $productId,
        'image_url' => buildImageUrl($firstImage),
    ], [], 201);
} catch (Throwable $e) {
    $pdo->rollBack();
    foreach ($savedColors as $sc) {
        deleteProductImageFile($sc['image']);
    }
    jsonResponse(false, 'Failed to save product: ' . $e->getMessage(), null, [], 500);
}
