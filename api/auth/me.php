<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/auth.php';

requireMethod(['GET']);
$user = requireAuth();

jsonResponse(true, 'Profile loaded.', [
    'user' => formatUserRow($user),
]);
