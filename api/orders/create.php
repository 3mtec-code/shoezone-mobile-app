<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['POST']);
$user = requireAuth();
$body = getJsonBody();

$shippingAddress = trim((string) ($body['shipping_address'] ?? ''));
$phone = trim((string) ($body['phone'] ?? ''));
$paymentMethod = strtolower(trim((string) ($body['payment_method'] ?? 'cod')));
$transactionRef = trim((string) ($body['transaction_ref'] ?? ''));
$latitude = isset($body['latitude']) && is_numeric($body['latitude']) ? (float) $body['latitude'] : null;
$longitude = isset($body['longitude']) && is_numeric($body['longitude']) ? (float) $body['longitude'] : null;

$errors = [];
if (strlen($shippingAddress) < 5) {
    $errors['shipping_address'] = 'Please enter a complete delivery address.';
}
if (!preg_match('/^\+?[0-9]{9,13}$/', $phone)) {
    $errors['phone'] = 'Phone number must be 9 to 13 digits.';
}
if (!in_array($paymentMethod, ['cod', 'telebirr'], true)) {
    $errors['payment_method'] = 'Payment method must be Cash on Delivery or Telebirr.';
}
if ($paymentMethod === 'telebirr' && strlen($transactionRef) < 4) {
    $errors['transaction_ref'] = 'Please enter your Telebirr transaction reference ID (min 4 chars).';
}
if (!empty($errors)) {
    jsonResponse(false, 'Validation failed.', null, $errors, 422);
}

$pdo = getDbConnection();
ensureOrderLocationColumns($pdo);

$cartStmt = $pdo->prepare(
    'SELECT
        ci.id,
        ci.product_id,
        ci.color_id,
        ci.size,
        ci.quantity,
        p.name AS product_name,
        p.price,
        p.stock,
        pc.color_name
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_colors pc ON pc.id = ci.color_id
     WHERE ci.user_id = ?'
);
$cartStmt->execute([$user['id']]);
$cartItems = $cartStmt->fetchAll();

if (empty($cartItems)) {
    jsonResponse(false, 'Your cart is empty.', null, [], 400);
}

$paymentStatus = $paymentMethod === 'telebirr' ? 'pending_verification' : 'unpaid';
$deliveryFee = 150.0;

try {
    $pdo->beginTransaction();

    // Lock product rows with FOR UPDATE inside transaction to prevent stock race conditions
    $lockStmt = $pdo->prepare('SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE');
    $subtotal = 0.0;
    $lockedItems = [];

    foreach ($cartItems as $ci) {
        $lockStmt->execute([$ci['product_id']]);
        $prod = $lockStmt->fetch();
        if (!$prod) {
            throw new RuntimeException("Product #{$ci['product_id']} is no longer available.");
        }
        $qty = (int) $ci['quantity'];
        $liveStock = (int) $prod['stock'];
        if ($qty > $liveStock) {
            throw new RuntimeException("Insufficient stock for {$prod['name']}. Only {$liveStock} left.");
        }
        $livePrice = (float) $prod['price'];
        $subtotal += $livePrice * $qty;
        $lockedItems[] = [
            'product_id' => (int) $prod['id'],
            'product_name' => (string) $prod['name'],
            'color_name' => trim((string) ($ci['color_name'] ?? 'Default')) ?: 'Default',
            'size' => (string) $ci['size'],
            'quantity' => $qty,
            'unit_price' => $livePrice,
        ];
    }

    $totalAmount = $subtotal + $deliveryFee;

    $orderStmt = $pdo->prepare(
        'INSERT INTO orders (user_id, total_amount, delivery_fee, status, payment_method, payment_status, transaction_ref, shipping_address, phone, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $orderStmt->execute([
        $user['id'],
        $totalAmount,
        $deliveryFee,
        'pending',
        $paymentMethod,
        $paymentStatus,
        $paymentMethod === 'telebirr' ? $transactionRef : null,
        $shippingAddress,
        $phone,
        $latitude,
        $longitude,
    ]);
    $orderId = (int) $pdo->lastInsertId();

    $itemStmt = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, color_name, size, quantity, unit_price)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $stockStmt = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');

    foreach ($lockedItems as $li) {
        $itemStmt->execute([
            $orderId,
            $li['product_id'],
            $li['product_name'],
            $li['color_name'],
            $li['size'],
            $li['quantity'],
            $li['unit_price'],
        ]);

        $stockStmt->execute([$li['quantity'], $li['product_id'], $li['quantity']]);
        if ($stockStmt->rowCount() === 0) {
            throw new RuntimeException("Stock update failed for {$li['product_name']}.");
        }
    }

    $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$user['id']]);

    // Notification for customer
    $notifStmt = $pdo->prepare(
        'INSERT INTO notifications (user_id, title, message, is_read) VALUES (?, ?, ?, 0)'
    );
    $notifStmt->execute([
        $user['id'],
        "Order #{$orderId} Placed",
        "Your order #{$orderId} for ETB " . number_format($totalAmount, 0) . ' has been received and is pending confirmation.',
    ]);

    // Notify seller/admin about the new order
    $payLabel = $paymentMethod === 'telebirr' ? "Telebirr Ref: {$transactionRef}" : 'Cash on Delivery';
    notifyAdmins(
        $pdo,
        "New Order #{$orderId}",
        "{$user['full_name']} placed order #{$orderId} for ETB " . number_format($totalAmount, 0) . " ({$payLabel})."
    );

    $pdo->commit();

    jsonResponse(true, 'Order placed successfully!', [
        'order_id' => $orderId,
        'total_amount' => $totalAmount,
        'status' => 'pending',
        'payment_status' => $paymentStatus,
    ], [], 201);
} catch (RuntimeException $e) {
    $pdo->rollBack();
    jsonResponse(false, $e->getMessage(), null, [], 400);
} catch (Throwable $e) {
    $pdo->rollBack();
    jsonResponse(false, 'Could not place order: ' . $e->getMessage(), null, [], 500);
}
