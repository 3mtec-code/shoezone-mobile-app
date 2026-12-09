-- ShoeZone Multi-Color & Filter Patch
-- Import this file AFTER database.sql in phpMyAdmin

USE `shoezone`;

-- 1. Extend products table with subtitle, gender, is_popular, is_new, type
ALTER TABLE `products`
  ADD COLUMN `subtitle` VARCHAR(160) NOT NULL DEFAULT '' AFTER `name`,
  ADD COLUMN `gender` ENUM('men', 'women', 'unisex') NOT NULL DEFAULT 'unisex' AFTER `brand`,
  ADD COLUMN `is_popular` TINYINT(1) NOT NULL DEFAULT 0 AFTER `sizes`,
  ADD COLUMN `is_new` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_popular`,
  ADD COLUMN `type` VARCHAR(30) NOT NULL DEFAULT 'running' AFTER `is_new`;

-- 2. Create product_colors table
CREATE TABLE IF NOT EXISTS `product_colors` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `color_name` VARCHAR(60) NOT NULL,
  `color_hex` VARCHAR(16) NOT NULL DEFAULT '#0F4D3A',
  `image` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_colors_product` (`product_id`),
  CONSTRAINT `fk_product_colors_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Add color_id to cart_items and color_name to order_items
ALTER TABLE `cart_items`
  ADD COLUMN `color_id` INT UNSIGNED DEFAULT NULL AFTER `product_id`,
  ADD KEY `idx_cart_color` (`color_id`),
  ADD CONSTRAINT `fk_cart_color` FOREIGN KEY (`color_id`) REFERENCES `product_colors` (`id`) ON DELETE SET NULL;

ALTER TABLE `order_items`
  ADD COLUMN `color_name` VARCHAR(60) NOT NULL DEFAULT 'Default' AFTER `product_name`;

-- 4. Seed 10 products with real studio photographs and color variants
INSERT INTO `products`
(`id`, `category_id`, `name`, `subtitle`, `brand`, `gender`, `description`, `price`, `stock`, `sizes`, `is_popular`, `is_new`, `type`, `image`) VALUES
(1, 1, 'Ultra Run Pro', 'Men''s Running Shoes', 'ShoeZone', 'men', 'Built for speed and endurance. Ultra Run Pro delivers superior cushioning, breathability, and support for every stride.', 4200.00, 24, '7,7.5,8,8.5,9,9.5,10', 1, 1, 'running', 'ultra_run_mint.jpg'),
(2, 1, 'Velocity Boost 2.0', 'Men''s Running Shoes', 'ShoeZone', 'men', 'Responsive foam midsole paired with an engineered mesh upper keeps your feet cool and energized during high-tempo runs.', 3850.00, 18, '7,7.5,8,8.5,9,9.5,10,11', 1, 0, 'running', 'velocity_boost_black.jpg'),
(3, 1, 'Aero Stride', 'Women''s Running Shoes', 'ShoeZone', 'women', 'Featherweight construction and adaptive arch cushioning designed for effortless daily road miles.', 3500.00, 20, '6,6.5,7,7.5,8,8.5,9', 1, 1, 'running', 'aero_stride_white.jpg'),
(4, 2, 'Apex Trail X', 'Men''s Trail Shoes', 'ShoeZone', 'men', 'Aggressive multi-directional lugs and reinforced toe protection built to conquer rocky paths and muddy ascents.', 4650.00, 14, '7.5,8,8.5,9,9.5,10,10.5', 1, 0, 'trail', 'apex_trail_forest.jpg'),
(5, 2, 'Highland Ridge GTX', 'Unisex Trail Shoes', 'ShoeZone', 'unisex', 'High-traction outsole and breathable gusseted tongue keep grit out on long Ethiopian highland trail adventures.', 4800.00, 12, '7,7.5,8,8.5,9,9.5,10', 1, 1, 'trail', 'highland_ridge_slate.jpg'),
(6, 3, 'Street Glide Low', 'Unisex Casual Sneakers', 'ShoeZone', 'unisex', 'Low-top court silhouette with crisp leather overlays, cushioned collar, and bold street-ready contrast.', 3950.00, 22, '6,7,7.5,8,8.5,9,9.5,10', 1, 1, 'casual', 'street_glide_red.jpg'),
(7, 1, 'Sky Breeze Runner', 'Women''s Running Shoes', 'ShoeZone', 'women', 'Airy mesh upper and responsive heel crash pad built for smooth morning jogs and all-day comfort.', 3400.00, 19, '6,6.5,7,7.5,8,8.5,9', 0, 1, 'running', 'ultra_run_blue.jpg'),
(8, 5, 'Night Pulse Trainer', 'Women''s Training Shoes', 'ShoeZone', 'women', 'Wide flat heel stability meets flexible forefoot grooves for studio HIIT, agility drills, and strength sessions.', 3600.00, 15, '6,6.5,7,7.5,8,8.5,9', 1, 0, 'running', 'ultra_run_black.jpg'),
(9, 4, 'Addis Lug Loafer', 'Women''s Formal Loafers', 'ShoeZone', 'women', 'Sculpted chunky lug sole paired with polished leather upper and metallic buckle detail for elevated formal wear.', 4700.00, 11, '6,6.5,7,7.5,8,8.5,9', 0, 1, 'formal', 'addis_lug_loafer.jpg'),
(10, 4, 'Addis Chelsea Boot', 'Men''s Formal Boots', 'ShoeZone', 'men', 'Hand-finished genuine leather Chelsea boot with elastic side gussets and cushioned footbed for crisp office and evening comfort.', 4900.00, 12, '7,8,8.5,9,9.5,10,10.5', 1, 1, 'formal', 'addis_chelsea_black.jpg');

-- Seed real color variants per product
INSERT INTO `product_colors` (`product_id`, `color_name`, `color_hex`, `image`) VALUES
(1, 'Mint Mist', '#34C38F', 'ultra_run_mint.jpg'),
(1, 'Stealth Black', '#1C2422', 'ultra_run_black.jpg'),
(1, 'Sky Blue', '#5EA8E6', 'ultra_run_blue.jpg'),

(2, 'Carbon Mint', '#0F4D3A', 'velocity_boost_black.jpg'),
(2, 'Glacier Mint', '#E7F2ED', 'ultra_run_mint.jpg'),

(3, 'Pearl Mint', '#A7E6CE', 'aero_stride_white.jpg'),
(3, 'Sky Mist', '#5EA8E6', 'ultra_run_blue.jpg'),

(4, 'Forest Moss', '#0F4D3A', 'apex_trail_forest.jpg'),
(4, 'Storm Slate', '#445754', 'highland_ridge_slate.jpg'),

(5, 'Storm Slate', '#445754', 'highland_ridge_slate.jpg'),
(5, 'Pine Forest', '#0F4D3A', 'apex_trail_forest.jpg'),

(6, 'Crimson Noir', '#A82026', 'street_glide_red.jpg'),
(6, 'Stealth Black', '#1C2422', 'ultra_run_black.jpg'),

(7, 'Sky Blue', '#5EA8E6', 'ultra_run_blue.jpg'),
(7, 'Pearl White', '#F1F5F3', 'aero_stride_white.jpg'),

(8, 'Matte Emerald', '#1E2422', 'ultra_run_black.jpg'),
(8, 'Carbon Mint', '#0F4D3A', 'velocity_boost_black.jpg'),

(9, 'Onyx Gold', '#1D201F', 'addis_lug_loafer.jpg'),
(9, 'Classic Black', '#171918', 'addis_chelsea_black.jpg'),

(10, 'Classic Black', '#171918', 'addis_chelsea_black.jpg'),
(10, 'Onyx Lug', '#2B2E2D', 'addis_lug_loafer.jpg');

-- Seed sample delivered order & reviews so ratings and review counts render realistically
INSERT INTO `orders` (`id`, `user_id`, `total_amount`, `delivery_fee`, `status`, `payment_method`, `shipping_address`, `phone`) VALUES
(1, 2, 4350.00, 150.00, 'delivered', 'telebirr', 'Bole Medhanialem, Addis Ababa', '+251911234567'),
(2, 3, 7500.00, 150.00, 'confirmed', 'cod', 'Kazanchis, Addis Ababa', '+251922345678');

INSERT INTO `order_items` (`order_id`, `product_id`, `product_name`, `color_name`, `size`, `quantity`, `unit_price`) VALUES
(1, 1, 'Ultra Run Pro', 'Mint Mist', '8.5', 1, 4200.00),
(2, 2, 'Velocity Boost 2.0', 'Carbon Mint', '9', 1, 3850.00),
(2, 3, 'Aero Stride', 'Pure Mint', '7.5', 1, 3500.00);

INSERT INTO `reviews` (`user_id`, `product_id`, `rating`, `comment`) VALUES
(2, 1, 5, 'Super lightweight and bouncy cushioning. Best running shoe I have bought in Addis!'),
(3, 1, 5, 'Love the mint colorway and breathable mesh.'),
(2, 2, 4, 'Great daily trainer with solid grip on wet pavement.'),
(3, 3, 5, 'Very comfortable fit right out of the box.'),
(2, 4, 5, 'Outstanding traction on Entoto trails!');

INSERT INTO `notifications` (`user_id`, `title`, `message`, `is_read`) VALUES
(2, 'Order #1 Delivered', 'Your ShoeZone order #1 has been delivered. Enjoy your new Ultra Run Pro!', 0),
(2, 'Welcome to ShoeZone', 'Explore our new running and trail collection with ETB pricing and fast delivery.', 1);
