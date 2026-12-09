================================================================
1. GITHUB REPOSITORY DESCRIPTION (Copy & Paste into GitHub About)
================================================================
Full-stack shoe e-commerce mobile app built with React Native (Expo + TypeScript) and a PHP/MySQL REST API. Features guest browsing, English & Amharic (አማርኛ) UI, voice & visual shoe search, OpenStreetMap delivery pinning, Telebirr/COD payment verification, live shipment tracking, and a seller admin dashboard.


================================================================
2. GITHUB TOPICS (Copy & Paste into GitHub Topics)
================================================================
react-native, expo, typescript, php, mysql, ecommerce, mobile-app, rest-api, openstreetmap, visual-search, voice-search, amharic, react-navigation, wampserver


================================================================
3. README CONTENT (Save as README.md or README.txt)
================================================================
# ShoeZone — Full-Stack Shoe E-Commerce Mobile App

ShoeZone is a full-stack mobile shoe shopping application built with React Native (Expo, TypeScript strict mode) and a PHP + MySQL REST API (WampServer). Designed with a mint-green athletic storefront theme, it supports both Customer Shopping and Seller/Admin Management with full English and Amharic (አማርኛ) language support.

----------------------------------------------------------------
KEY FEATURES
----------------------------------------------------------------

Customer Experience:
- Guest Browsing First: Browse products, filter categories, inspect color variants, and read reviews without forced login; authentication is prompted only for cart, wishlist, reviews, or checkout.
- Authentication & Security: Email/Password login, Register, Forgot/Reset Password, Change Password, Continue with Google, and Continue with Phone (6-digit OTP). Tokens are stored securely with expo-secure-store.
- Bilingual UI (English & አማርኛ): Instant language switcher on Home, Login, and Profile screens with persisted preference.
- Amazon-Style Smart Search:
  * Debounced text search with category, price range, and sort filters.
  * Voice-Based Search (English & Amharic natural-language query parser for keywords, price limits, and sorting).
  * Visual Search (take a photo or pick from gallery; PHP GD analyzes dominant color and ranks matching shoes with match percentages).
- Product Details & Verified Reviews: Multi-color image switcher, size selector, 5-star rating breakdown bars, star filter, and verified-purchase reviews.
- Cart & OpenStreetMap Checkout: Live stock warnings, quantity stepper, interactive OpenStreetMap (Leaflet + Nominatim reverse geocoding + GPS pin), Cash on Delivery, and Telebirr transaction reference checkout.
- Orders & Package Tracking: Tracking ID, estimated delivery date, vertical shipment milestone timeline, pinned OpenStreetMap delivery location, one-tap Reorder, and pending order cancellation.
- Real-Time Notifications: Unread notification polling with order status alerts.

Seller / Admin Console (Role-Protected Drawer):
- Live Seller Cart Detection: Real-time cart activity feed and alerts whenever customers add shoes to their cart or place orders.
- Store Analytics Dashboard: Total customers, active carts, total orders, revenue (ETB), orders by status, and low-stock alerts.
- Product & Multi-Color Variant CRUD: Create/edit/delete shoes with quick-tap sizes and multipart image uploads per color.
- Order & Payment Management: Strict order status state machine (pending -> confirmed -> shipped -> delivered / cancelled) and Telebirr/COD payment verification (unpaid, pending_verification, paid, refunded).
- Category & User Management: Create, rename, and delete categories; search users, toggle roles, and activate/deactivate accounts.

----------------------------------------------------------------
TECH STACK
----------------------------------------------------------------
Frontend: React Native, Expo, TypeScript (strict mode), React Navigation (Native Stack, Bottom Tabs, Drawer), Axios, React Hook Form + Yup, Expo SecureStore, Expo Image Picker, Expo Location, React Native WebView (OpenStreetMap + Leaflet), Expo Linear Gradient, Expo Image, Inter Fonts, Ionicons.
Backend: Plain PHP 8+ REST API, MySQL / MariaDB (PDO prepared statements + transactions), PHP GD (Visual Search), Apache (.htaccess protection).

----------------------------------------------------------------
PROJECT STRUCTURE
----------------------------------------------------------------
ShoeZone/
├── api/                     # PHP REST API + SQL schema
│   ├── config/database.php
│   ├── helpers/             # auth, json response, image upload
│   ├── auth/                # login, register, google, phone OTP, reset
│   ├── products/            # list, detail, create, update, delete, visual_search
│   ├── categories/          # CRUD endpoints
│   ├── cart/                # list, add (with seller alert), update, remove, clear
│   ├── wishlist/            # list, toggle
│   ├── orders/              # create (FOR UPDATE locking), list, detail, cancel, reorder
│   ├── reviews/             # verified-buyer reviews
│   ├── notifications/       # list, unread_count, mark_read
│   ├── admin/               # dashboard, orders, order_status, payment_status, users
│   ├── database.sql
│   └── patch_colors.sql
├── uploads/products/        # Product shoe photos
└── app/                     # Expo React Native TypeScript app
    ├── App.tsx
    ├── app.json
    ├── babel.config.js
    ├── tsconfig.json
    └── src/
        ├── config.ts
        ├── i18n/            # English & Amharic translations
        ├── theme/
        ├── types/
        ├── api/
        ├── context/
        ├── hooks/
        ├── utils/
        ├── components/
        ├── navigation/
        └── screens/

----------------------------------------------------------------
SETUP & INSTALLATION
----------------------------------------------------------------
1. Backend (WampServer + MySQL):
   - Copy the ShoeZone folder into C:\wamp64\www\ShoeZone\.
   - Start WampServer (wait for green icon).
   - Import api/database.sql and api/patch_colors.sql in phpMyAdmin (or let api/config/database.php auto-bootstrap on first API request).
   - Ensure Apache port 80 is allowed in Windows Firewall for your local Wi-Fi / Hotspot network.

2. Frontend (Expo Go):
   - cd app
   - npm install
   - Update FALLBACK_HOST in src/config.ts with your PC IPv4 address from ipconfig (Expo Go also auto-detects Metro's LAN IP automatically).
   - npx expo start
   - Scan the QR code with Expo Go on your phone (same Wi-Fi / Hotspot).

----------------------------------------------------------------
DEMO ACCOUNTS
----------------------------------------------------------------
- Admin / Seller: admin@shoezone.com / Admin@123
- Customer:       customer@shoezone.com / Customer@123
