# ShoeZone Mobile App (React Native + Expo + PHP WAMP)

ShoeZone is a full-stack shoe shopping mobile application built with **React Native (Expo)**, **TypeScript (strict mode)**, and a **PHP + MySQL (WampServer)** REST API.

---

## Project Structure

```text
C:\wamp64\www\ShoeZone\
├── api\                     # PHP REST API + SQL scripts
│   ├── config\database.php
│   ├── helpers\
│   ├── auth\
│   ├── products\
│   ├── categories\
│   ├── cart\
│   ├── wishlist\
│   ├── orders\
│   ├── reviews\
│   ├── notifications\
│   ├── admin\
│   ├── database.sql
│   └── patch_colors.sql
├── uploads\products\        # Product color variant images
└── app\                     # Expo React Native TypeScript app
    ├── App.tsx
    ├── app.json
    ├── babel.config.js
    ├── tsconfig.json
    └── src\
```

---

## 1. WAMP & Database Setup

1. Start **WampServer** and verify the tray icon turns **green** (Apache + MySQL running).
2. Open **phpMyAdmin** (`http://localhost/phpmyadmin`).
3. Create / select database `shoezone` and import:
   - **First:** `C:\wamp64\www\ShoeZone\api\database.sql`
   - **Second:** `C:\wamp64\www\ShoeZone\api\patch_colors.sql`
4. Verify the `uploads\products\` directory exists at `C:\wamp64\www\ShoeZone\uploads\products\` and contains the seeded `.png` shoe images.
5. Quick API sanity check in browser:
   - Open `http://localhost/shoezone/api/products/list.php`
   - You should see JSON with `"success": true` and 12 seeded shoe products.

---

## 2. Configure `BASE_URL` with Your PC IPv4 Address

Your physical phone (running Expo Go) cannot reach `localhost` on your PC—it needs your computer's local Wi-Fi IPv4 address.

1. Open Command Prompt / PowerShell on Windows and run:
   ```powershell
   ipconfig
   ```
2. Find your **Wireless LAN adapter Wi-Fi → IPv4 Address** (for example `192.168.1.5`).
3. Edit `C:\wamp64\www\ShoeZone\app\src\config.ts`:
   ```ts
   export const BASE_URL = 'http://192.168.1.5/shoezone/api/';
   export const IMAGE_BASE = 'http://192.168.1.5/shoezone/uploads/products/';
   ```
   > **Note:** On an **Android Emulator**, use `10.0.2.2` instead of your LAN IP (`http://10.0.2.2/shoezone/api/`).

---

## 3. Install & Run the Mobile App

```powershell
cd C:\wamp64\www\ShoeZone\app
npm install
npx expo start
```

1. Ensure your **phone and PC are on the same Wi-Fi network**.
2. Open **Expo Go** on Android/iOS and scan the QR code printed in the terminal.
3. Run a TypeScript type check anytime:
   ```powershell
   npx tsc --noEmit
   ```

---

## 4. Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@shoezone.com` | `Admin@123` |
| **Customer** | `customer@shoezone.com` | `Customer@123` |
| **Customer 2** | `sara@shoezone.com` | `Customer@123` |

---

## 5. Postman Quick Tests

- **List Popular Shoes:** `GET http://localhost/shoezone/api/products/list.php?filter=popular`
- **Product Detail (with colors & sizes):** `GET http://localhost/shoezone/api/products/detail.php?id=1`
- **Login:** `POST http://localhost/shoezone/api/auth/login.php` with JSON `{"email":"customer@shoezone.com","password":"Customer@123"}`
- **Add to Cart:** `POST http://localhost/shoezone/api/cart/add.php` (`Authorization: Bearer <TOKEN>`, body `{"product_id":1,"color_id":1,"size":"8.5","quantity":1}`)
- **Create Product (Admin multipart):** `POST http://localhost/shoezone/api/products/create.php` (`Authorization: Bearer <ADMIN_TOKEN>`, form-data with `name`, `subtitle`, `brand`, `category_id`, `gender`, `type`, `description`, `price`, `stock`, `sizes`, `colors[0][name]`, `colors[0][hex]`, `colors[0][image]`)

---

## 6. Troubleshooting

- **"Cannot connect to the server. Check your Wi-Fi and make sure WAMP is running."**
  1. Confirm WampServer is **green** and Apache is listening on port `80`.
  2. Check `ipconfig` again—DHCP can reassign your PC's IPv4 address after reconnecting to Wi-Fi. Update `src/config.ts`.
  3. **Windows Firewall blocking port 80:** Open *Windows Defender Firewall → Allow an app or feature* (or create an Inbound TCP rule allowing **Port 80** on Private networks) so your phone can reach WAMP Apache.
  4. **Phone and PC on different networks:** Turn off Mobile Data or guest Wi-Fi isolation; both devices must share the same local subnet (or connect your PC to your phone's hotspot).
- **401 Unauthorized on WAMP:**
  Ensure Apache `mod_rewrite` / `mod_setenvif` is enabled so `api/.htaccess` forwards the `Authorization: Bearer ...` header to PHP.
- **Images not showing:**
  Verify `IMAGE_BASE` in `src/config.ts` uses the same IPv4 address as `BASE_URL` and test opening `http://<YOUR_IP>/shoezone/uploads/products/ultra_run_mint.png` from your phone's browser.
