<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';
require_once __DIR__ . '/../helpers/upload.php';

requireMethod(['POST']);
requireAdmin();

$id = (int) ($_POST['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    jsonResponse(false, 'Product ID is required.', null, [], 422);
}

$pdo = getDbConnection();
$existStmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
$existStmt->execute([$id]);
$existing = $existStmt->fetch();
if (!$existing) {
    jsonResponse(false, 'Product not found.', null, [], 404);
}

$name = trim((string) ($_POST['name'] ?? $existing['name']));
$subtitle = trim((string) ($_POST['subtitle'] ?? $existing['subtitle']));
$brand = trim((string) ($_POST['brand'] ?? $existing['brand']));
$categoryId = (int) ($_POST['category_id'] ?? $existing['category_id']);
$gender = strtolower(trim((string) ($_POST['gender'] ?? $existing['gender'])));
$type = strtolower(trim((string) ($_POST['type'] ?? $existing['type'])));
$description = trim((string) ($_POST['description'] ?? $existing['description']));
$price = (float) ($_POST['price'] ?? $existing['price']);
$stock = (int) ($_POST['stock'] ?? $existing['stock']);
$sizes = trim((string) ($_POST['sizes'] ?? $existing['sizes']));
$isPopular = isset($_POST['is_popular']) ? (filter_var($_POST['is_popular'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $existing['is_popular'];
$isNew = isset($_POST['is_new']) ? (filter_var($_POST['is_new'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0) : (int) $existing['is_new'];

$errors = [];
if (strlen($name) < 2) {
    $errors['name'] = 'Product name is required.';
}
if ($price <= 0) {
    $errors['price'] = 'Price must be greater than 0.';
}
if ($stock < 0) {
    $errors['stock'] = 'Stock cannot be negative.';
}
if (!in_array($gender, ['men', 'women', 'unisex'], true)) {
    $errors['gender'] = 'Invalid gender.';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$colorsInput = $_POST['colors'] ?? [];
$colorFiles = $_FILES['colors'] ?? null;

$finalColors = [];
$newlyUploaded = [];

if (is_array($colorsInput) && count($colorsInput) > 0) {
    foreach ($colorsInput as $idx => $colorMeta) {
        $cId = isset($colorMeta['id']) ? (int) $colorMeta['id'] : 0;
        $cName = trim((string) ($colorMeta['name'] ?? ''));
        $cHex = trim((string) ($colorMeta['hex'] ?? '#0F4D3A'));
        $existingImage = trim((string) ($colorMeta['existing_image'] ?? ''));

        if ($cName === '') {
            jsonResponse(false, "Color #" . ($idx + 1) . " name is required.", null, ['colors' => 'Color name required.'], 422);
        }

        $imageName = $existingImage;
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
            $uploadResult = saveUploadedProductImage($fileEntry);
            if (!$uploadResult['ok']) {
                foreach ($newlyUploaded as $nf) {
                    deleteProductImageFile($nf);
                }
                jsonResponse(false, $uploadResult['error'], null, ['colors' => $uploadResult['error']], 422);
            }
            $imageName = $uploadResult['filename'];
            $newlyUploaded[] = $imageName;
        }

        if ($imageName === '' && $cId > 0) {
            $oldCol = $pdo->prepare('SELECT image FROM product_colors WHERE id = ? AND product_id = ? LIMIT 1');
            $oldCol->execute([$cId, $id]);
            $oldImg = $oldCol->fetchColumn();
            if ($oldImg) {
                $imageName = (string) $oldImg;
            }
        }

        if ($imageName === '') {
            foreach ($newlyUploaded as $nf) {
                deleteProductImageFile($nf);
            }
            jsonResponse(false, "Image is required for color '{$cName}'.", null, ['colors' => 'Color image required.'], 422);
        }

        $finalColors[] = [
            'id' => $cId,
            'name' => $cName,
            'hex' => $cHex,
            'image' => $imageName,
        ];
    }
}

try {
    $pdo->beginTransaction();

    $fallbackImg = !empty($finalColors) ? $finalColors[0]['image'] : (string) $existing['image'];

    $upd = $pdo->prepare(
        'UPDATE products
         SET category_id = ?, name = ?, subtitle = ?, brand = ?, gender = ?, type = ?,
             description = ?, price = ?, stock = ?, sizes = ?, is_popular = ?, is_new = ?, image = ?
         WHERE id = ?'
    );
    $upd->execute([
        $categoryId,
        $name,
        $subtitle,
        $brand,
        $gender,
        $type,
        $description,
        $price,
        $stock,
        $sizes,
        $isPopular,
        $isNew,
        $fallbackImg,
        $id,
    ]);

    if (!empty($finalColors)) {
        // Keep existing IDs referenced by cart_items where updated, remove deleted ones
        $keptIds = array_values(array_filter(array_column($finalColors, 'id'), static fn(int $cid): bool => $cid > 0));
        if (!empty($keptIds)) {
            $placeholders = implode(',', array_fill(0, count($keptIds), '?'));
            $delStmt = $pdo->prepare("DELETE FROM product_colors WHERE product_id = ? AND id NOT IN ({$placeholders})");
            $delStmt->execute(array_merge([$id], $keptIds));
        } else {
            $pdo->prepare('DELETE FROM product_colors WHERE product_id = ?')->execute([$id]);
        }

        $updColor = $pdo->prepare('UPDATE product_colors SET color_name = ?, color_hex = ?, image = ? WHERE id = ? AND product_id = ?');
        $insColor = $pdo->prepare('INSERT INTO product_colors (product_id, color_name, color_hex, image) VALUES (?, ?, ?, ?)');

        foreach ($finalColors as $fc) {
            if ($fc['id'] > 0) {
                $updColor->execute([$fc['name'], $fc['hex'], $fc['image'], $fc['id'], $id]);
            } else {
                $insColor->execute([$id, $fc['name'], $fc['hex'], $fc['image']]);
            }
        }
    }

    $pdo->commit();
    jsonResponse(true, 'Product updated successfully.', ['id' => $id]);
} catch (Throwable $e) {
    $pdo->rollBack();
    foreach ($newlyUploaded as $nf) {
        deleteProductImageFile($nf);
    }
    jsonResponse(false, 'Failed to update product: ' . $e->getMessage(), null, [], 500);
}
