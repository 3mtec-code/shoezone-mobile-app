<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);

$styleHint = strtolower(trim((string) ($_POST['style_hint'] ?? '')));

$detectedRgb = null;
$detectedHex = '#0F4D3A';

if (
    isset($_FILES['image']) &&
    ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK &&
    is_uploaded_file((string) $_FILES['image']['tmp_name'])
) {
    $rawBytes = @file_get_contents((string) $_FILES['image']['tmp_name']);
    if ($rawBytes !== false && function_exists('imagecreatefromstring')) {
        $img = @imagecreatefromstring($rawBytes);
        if ($img !== false) {
            $w = imagesx($img);
            $h = imagesy($img);
            // Sample the central 60% of the image (where the shoe typically sits)
            $xStart = (int) floor($w * 0.2);
            $xEnd = (int) ceil($w * 0.8);
            $yStart = (int) floor($h * 0.2);
            $yEnd = (int) ceil($h * 0.8);
            $stepX = max(1, (int) floor(($xEnd - $xStart) / 20));
            $stepY = max(1, (int) floor(($yEnd - $yStart) / 20));

            $rSum = 0;
            $gSum = 0;
            $bSum = 0;
            $samples = 0;

            for ($x = $xStart; $x < $xEnd; $x += $stepX) {
                for ($y = $yStart; $y < $yEnd; $y += $stepY) {
                    $rgb = imagecolorat($img, $x, $y);
                    $r = ($rgb >> 16) & 0xFF;
                    $g = ($rgb >> 8) & 0xFF;
                    $b = $rgb & 0xFF;
                    // Skip pure white background pixels when possible
                    if ($r > 242 && $g > 242 && $b > 242) {
                        continue;
                    }
                    $rSum += $r;
                    $gSum += $g;
                    $bSum += $b;
                    $samples++;
                }
            }

            if ($samples === 0) {
                $rgb = imagecolorat($img, (int) ($w / 2), (int) ($h / 2));
                $detectedRgb = [($rgb >> 16) & 0xFF, ($rgb >> 8) & 0xFF, $rgb & 0xFF];
            } else {
                $detectedRgb = [
                    (int) round($rSum / $samples),
                    (int) round($gSum / $samples),
                    (int) round($bSum / $samples),
                ];
            }

            $detectedHex = sprintf('#%02X%02X%02X', $detectedRgb[0], $detectedRgb[1], $detectedRgb[2]);
            unset($img);
        }
    }
}

if ($detectedRgb === null) {
    // Fallback if no GD or image bytes unavailable
    $detectedRgb = [52, 195, 143];
    $detectedHex = '#34C38F';
}

function hexToRgbArray(string $hex): array
{
    $clean = ltrim(trim($hex), '#');
    if (strlen($clean) !== 6) {
        return [15, 77, 58];
    }
    return [
        hexdec(substr($clean, 0, 2)),
        hexdec(substr($clean, 2, 2)),
        hexdec(substr($clean, 4, 2)),
    ];
}

$pdo = getDbConnection();
$sql = "
    SELECT
        p.id,
        p.category_id,
        c.name AS category_name,
        p.name,
        p.subtitle,
        p.brand,
        p.gender,
        p.type,
        p.price,
        p.stock,
        p.sizes,
        p.is_popular,
        p.is_new,
        p.image AS fallback_image,
        pc.id AS color_id,
        pc.color_name,
        pc.color_hex,
        pc.image AS color_image,
        (SELECT COUNT(*) FROM product_colors pc2 WHERE pc2.product_id = p.id) AS colors_count,
        COALESCE((SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id), 0) AS rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN product_colors pc ON pc.product_id = p.id
";

$rows = $pdo->query($sql)->fetchAll();
$bestPerProduct = [];
$maxDistance = 441.67; // sqrt(255^2 * 3)

foreach ($rows as $row) {
    $pid = (int) $row['id'];
    $cRgb = hexToRgbArray((string) ($row['color_hex'] ?? '#0F4D3A'));

    $dist = sqrt(
        pow($detectedRgb[0] - $cRgb[0], 2) +
        pow($detectedRgb[1] - $cRgb[1], 2) +
        pow($detectedRgb[2] - $cRgb[2], 2)
    );

    $score = max(55, (int) round((1 - ($dist / $maxDistance)) * 100));
    if ($styleHint !== '' && strtolower((string) $row['type']) === $styleHint) {
        $score = min(99, $score + 12);
    }

    if (!isset($bestPerProduct[$pid]) || $score > $bestPerProduct[$pid]['match_percent']) {
        $img = $row['color_image'] ?: $row['fallback_image'];
        $sizesRaw = array_filter(array_map('trim', explode(',', (string) $row['sizes'])));
        $bestPerProduct[$pid] = [
            'id' => $pid,
            'category_id' => (int) $row['category_id'],
            'category_name' => (string) ($row['category_name'] ?? ''),
            'name' => (string) $row['name'],
            'subtitle' => (string) $row['subtitle'],
            'brand' => (string) $row['brand'],
            'gender' => (string) $row['gender'],
            'type' => (string) $row['type'],
            'price' => (float) $row['price'],
            'stock' => (int) $row['stock'],
            'sizes' => array_values($sizesRaw),
            'is_popular' => (int) $row['is_popular'] === 1,
            'is_new' => (int) $row['is_new'] === 1,
            'image_url' => buildImageUrl($img),
            'default_color_id' => $row['color_id'] !== null ? (int) $row['color_id'] : null,
            'matched_color_name' => (string) ($row['color_name'] ?? 'Default'),
            'match_percent' => $score,
            'colors_count' => (int) $row['colors_count'],
            'rating' => (float) $row['rating'],
            'review_count' => (int) $row['review_count'],
        ];
    }
}

$matches = array_values($bestPerProduct);
usort($matches, static fn(array $a, array $b): int => $b['match_percent'] <=> $a['match_percent']);
$matches = array_slice($matches, 0, 8);

jsonResponse(true, 'Visual search complete.', [
    'detected_hex' => $detectedHex,
    'items' => $matches,
]);
