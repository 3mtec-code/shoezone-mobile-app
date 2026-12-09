# 👟 ShoeZone: Full-Stack Shoe E-Commerce Mobile App

ShoeZone is a full-stack mobile shoe shopping app built with **React Native (Expo, TypeScript strict mode)** and a **PHP + MySQL REST API (WampServer)**. It has a mint-green athletic storefront design and supports both customer shopping and seller/admin management, in **English and Amharic (አማርኛ)**.

## ✨ Key Features

### Customer Experience
- **Guest browsing first:** browse products, filter categories, view color variants and read reviews without logging in. Login is requested only for cart, wishlist, reviews or checkout.
- **Authentication and security:** email/password login, register, forgot/reset password, change password, Google sign-in and phone sign-in (6-digit OTP). Tokens are stored with `expo-secure-store`.
- **Bilingual UI (English and አማርኛ):** language switcher on Home, Login and Profile, with the choice saved.
- **Smart search:**
  - Debounced text search with category, price range and sort filters
  - Voice search (English and Amharic) that understands keywords, price limits and sorting
  - Visual search: take or pick a photo, and PHP GD finds shoes by dominant color with match percentages
- **Product details and verified reviews:** multi-color image switcher, size selector, star breakdown, star filter, verified-purchase reviews.
- **Cart and OpenStreetMap checkout:** live stock warnings, quantity stepper, interactive map (Leaflet + Nominatim + GPS pin), Cash on Delivery or Telebirr transaction reference.
- **Orders and tracking:** tracking ID, estimated delivery date, shipment timeline, delivery location map, one-tap reorder, cancel pending orders.
- **Notifications:** unread count polling with order status alerts.

### Seller / Admin Console (role-protected drawer)
- **Live cart activity:** alerts when customers add shoes to their cart or place orders.
- **Analytics dashboard:** customers, active carts, orders, revenue (ETB), orders by status, low-stock alerts.
- **Product CRUD with color variants:** create, edit and delete shoes with multipart image uploads per color.
- **Order and payment management:** order status flow (pending → confirmed → shipped → delivered / cancelled) and payment verification (unpaid, pending_verification, paid, refunded).
- **Category and user management:** manage categories, search users, change roles, activate or deactivate accounts.

## 🛠 Tech Stack
| Part | Technology |
|------|------------|
| Mobile app | React Native, Expo, TypeScript (strict) |
| Navigation | React Navigation (Native Stack, Bottom Tabs, Drawer) |
| Forms and HTTP | React Hook Form + Yup, Axios |
| Device features | Expo SecureStore, Image Picker, Location, Linear Gradient, Image, WebView (OpenStreetMap + Leaflet) |
| Back end | PHP 8+ REST API, PDO prepared statements + transactions, PHP GD |
| Database | MySQL / MariaDB (phpMyAdmin) |
| Server | WampServer (Apache) |

## 📁 Project Structure
```
ShoeZone/
├── api/                # PHP REST API + SQL schema
│   ├── config/         # database connection
│   ├── helpers/        # auth, JSON response, image upload
│   ├── auth/           # login, register, Google, phone OTP, reset
│   ├── products/       # list, detail, create, update, delete, visual_search
│   ├── categories/     # CRUD
│   ├── cart/  wishlist/  orders/  reviews/  notifications/
│   ├── admin/          # dashboard, orders, payments, users
│   ├── database.sql
│   └── patch_colors.sql
├── uploads/products/   # product photos
└── app/                # Expo React Native TypeScript app
    └── src/            # i18n, theme, types, api, context, hooks,
                        # utils, components, navigation, screens
```

## 🚀 Setup and Installation

### 1. Backend (WampServer + MySQL)
1. Copy the `ShoeZone` folder to `C:\wamp64\www\ShoeZone\`.
2. Start WampServer and wait for the green icon.
3. Import `api/database.sql` and `api/patch_colors.sql` in phpMyAdmin.
4. Allow Apache (port 80) in Windows Firewall for your Wi-Fi or hotspot network.

### 2. Mobile app (Expo Go)
```bash
cd app
npm install
npx expo start
```
1. Set `FALLBACK_HOST` in `src/config.ts` to your PC's IPv4 address (run `ipconfig`).
2. Scan the QR code with **Expo Go** on your phone (same Wi-Fi or hotspot).

## 🔑 Demo Accounts
| Role | Email | Password |
|------|-------|----------|
| Admin / Seller | admin@shoezone.com | Admin@123 |
| Customer | customer@shoezone.com | Customer@123 |

> These accounts are for demonstration only. Change them before any real use.

## 📌 Notes
- Built as a Mobile Application Development mini-project.
- The app talks to the PHP API over local HTTP. Use HTTPS in production.
