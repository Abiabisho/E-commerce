# 📖 Merkato Store — Complete User & Operational Manual

Welcome to the **Merkato Store** User Manual! This guide explains every feature of this localized Ethiopian e-commerce application.

---

## 🧭 Navigation & Visuals

When you launch Merkato Store, you will land on the **AliExpress-Style Homepage**:
1.  **Promotion Carousel**: Banners displaying active coupons, discount codes, and seller announcements.
2.  **Category Quick Filters**: Interactive badges allowing you to filter items instantly (e.g., Electronics, Clothing, Home & Living).
3.  **Flash Deals Scroll**: A horizontal carousel highlighting discounted items with an active countdown timer.
4.  **Super Deals & Top Picks**: Recommended items displaying ratings and total sales metrics.
5.  **Trust Strip**: Visual indicators of "Free Shipping" (threshold: 2,750+ ETB), "Buyer Protection", and "Secure Payments".

**Main Menu Items**:
*   `Home`: Returns to the main storefront dashboard.
*   `Products`: Opens the full catalog with custom category sidebars, price query filters, sorting options, and paginated grids.
*   `Sell`: Gateway to seller registration and product uploading.
*   `🎧 (Headset Icon)`: Mounts the AI-powered support desk helper.
*   `🔔 (Bell Icon)`: Displays your notifications.
*   `👤 (User Avatar)`: Sign in, register, or manage profile details.

---

## 🔐 Creating & Configuring Accounts

### 1. Registration
1.  Click the **User Avatar** (👤) in the header navigation.
2.  Select the **Register** tab.
3.  Fill in your **Full Name**, **Email Address**, **Phone Number** (supports standard Ethiopian formats beginning with `+251` or `09`), and a secure password.
4.  Click **Register**.
5.  **Onboarding Wizard**: After successful registration, a welcoming wizard will guide you through choosing preferred shopping categories, setting locations, and adjusting notification presets.

### 2. Signing In
1.  Click the **User Avatar** (👤) ➔ select the **Sign In** tab.
2.  Provide your email and password credentials.
3.  Click **Sign In** to log in.

### 3. Setting Up a Shipping Address (Crucial for Checkout)
To prevent orders from shipping to generic fallback locations, checkout requires at least one shipping address:
1.  Navigate to **My Profile** ➔ **Shipping Addresses**.
2.  Click **+ Add Address**.
3.  Input your details: Label (e.g. Home, Work), City (e.g. Addis Ababa), Sub-City, Woreda, Street address, and a contact phone number.
4.  Check **Set as default** if this is your main address.
5.  **📍 Use My Location**: Click this button to retrieve your current GPS coordinates. The app parses your coordinates using reverse geocoding via OpenStreetMap to automatically populate your City and Street.
6.  Click **Save Address**.

---

## 🛒 Wishlists & Shopping Carts

### 1. Browsing & Wishlists
*   While browsing, click the **Heart Icon** on any product card to save it.
*   Open the **Wishlist Page** from your profile dropdown to see your saved items.
*   Click **Add to Cart** on any wishlist item to move it into your cart.

### 2. Cart Management
*   Click **Add to Cart** on any product card or details modal.
*   The cart indicator in the header will update in real time.
*   Click the **Cart Icon** (🛒) in the header to view your items, adjust quantities, or remove products.

---

## 💳 Checkout & Chapa Payment Flow

Merkato Store integrates the **Chapa API Payment Gateway** (in test mode).

### 1. Checkout Address Validation
*   Before initiating checkout, you **must select an address** from your saved address card checklist in the cart panel.
*   If you have no saved addresses, the checkout button will be blocked, and a warning toast will ask you to add one in your profile section.
*   *For "Buy Now" direct purchases*: If no shipping address is configured, the modal blocks checkout, displays a reminder, and redirects you to the profile address form automatically.

### 2. Payment Steps
1.  Verify your Subtotal and Shipping fees (Free for orders over 2,750 ETB; otherwise 350 ETB).
2.  Type any active coupon code and click **Apply**:
    *   `MERKATO2026` — 10% discount.
    *   `WELCOME` — 15% discount.
    *   `SAVE500` — 500 ETB flat discount.
    *   `FREESHIP` — Free shipping.
3.  Click **Pay with Chapa**.
4.  You will be securely redirected to Chapa's payment form.
5.  Select your preferred method: **TeleBirr**, **CBE Birr**, **M-Pesa**, **Amole**, or **Bank Transfer**.
6.  Once confirmed, Chapa redirects you back to the Merkato Store order confirmation page, and your cart is cleared.

---

## 🏪 Seller Hub

Merkato Store features a multi-vendor marketplace:

### 1. Become a Seller
1.  Navigate to the **Sell** tab.
2.  Click **Become a Seller**.
3.  Provide your Business Name, Phone Number, Shop Location, Primary Category, and Description.
4.  Click **Submit Application**.
5.  Wait for Admin approval (instantly granted for test runs).

### 2. Post Your Ad (Product Listing)
1.  Go to the **Post Your Ad** tab.
2.  Fill in the Product Name, Price, Category, stock count, description, and paste image links.
3.  Click **Post Ad**. Your images are automatically watermarked by the server before saving.

---

## 🎧 Support Desk & FOMO Notifications

### 1. Help Desk
*   Tap the **headset icon** in the header.
*   Use the interactive support chat widget. Click on common query buttons (like "How to Track Order" or "Seller Info") or type your own question to receive real-time automated help.

### 2. FOMO purchase Notifications
*   To simulate active customer engagement, real-time social proof toasts ("Abebe from Addis Ababa purchased Samsung Galaxy S24 5 mins ago!") appear periodically at the bottom left of the screen.

---

## 👑 Administrative Dashboard

Admin credentials: `admin@merkato.et` / `Admin@123`.

Once logged in, click your user avatar and select **Admin Dashboard** to manage:
*   **Overview**: Key performance indicators, including total sales revenue in ETB, pending orders count, and low stock warnings.
*   **Users**: A list of all users. You can promote/demote roles (User, Seller, Admin) or restrict/ban users.
*   **Orders**: Track all orders. Update delivery status from `Pending` ➔ `Confirmed` ➔ `Processing` ➔ `Shipped` ➔ `Delivered` ➔ `Cancelled`.
*   **Reports**: Review customer reports regarding sellers and resolve or dismiss complaints.

---

## 🚀 System Startup Guide

To boot up the complete full-stack platform locally, follow this terminal execution guide:

### Step 0: Populate / Seed the Database (Run Only Once)
Before running the server for the first time, you must populate the database with product listings and accounts:
1. Open a terminal.
2. Navigate to the `server` directory:
   ```bash
   cd server
   ```
3. Run the database seed script:
   ```bash
   npm run seed
   ```
   *Note: This script will check if your MongoDB is online. If MongoDB is online, it will seed MongoDB. If MongoDB is offline, it will seed your SQLite database file. You only need to run this command once to fill the database.*

### Step 1: Initialize the Backend Server
1. Launch a terminal window.
2. Change folder directory to the `server` directory:
   ```bash
   cd server
   ```
3. Run the backend boot script:
   ```bash
   npm run dev
   ```
4. Verify the startup logs:
   * It will show checking MongoDB availability.
   * If MongoDB is online: `✅ MongoDB connection successful! Running server in MONGODB mode.`
   * If MongoDB is offline: `⚠️ MongoDB connection failed. Falling back to SQLite... 💾 SQLite initialized!`
   * It will show that it is listening on `http://localhost:5000`.

### Step 2: Initialize the Frontend Vite Client
1. Open a **new, separate terminal tab or window** (keep the backend terminal active).
2. Ensure your terminal path is located at the project **root directory** (`my-react-app`).
3. Run the client boot script:
   ```bash
   npm run dev
   ```
4. Check the Vite compile links:
   * It will present local hosting links (usually `http://localhost:5173/`).
5. Open your web browser and load `http://localhost:5173/` to interact with the marketplace.

