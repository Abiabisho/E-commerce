# 🏪 Merkato Store — Premier Online Marketplace for Ethiopia

[![Built with React](https://img.shields.io/badge/React-18-blue?logo=react&style=flat-square)](https://reactjs.org)
[![Vite](https://img.shields.io/badge/Vite-4-purple?logo=vite&style=flat-square)](https://vitejs.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-green?logo=node.js&style=flat-square)](https://expressjs.com)
[![Payment](https://img.shields.io/badge/Payment-Chapa-brightgreen&style=flat-square)](https://chapa.co)
[![Database](https://img.shields.io/badge/Database-MongoDB%20%7C%20SQLite-blue&style=flat-square)](#)

**Merkato Store** is a full-stack, multi-vendor e-commerce platform custom-tailored for the Ethiopian retail ecosystem. It blends modern e-commerce paradigms (such as AliExpress-style layouts, dynamic search, and live chat) with localized Ethiopian integrations, including **Chapa Payment Gateway** (TeleBirr, CBE Birr, M-Pesa) and a unique **Automated Dual-Database system** (MongoDB with SQLite fallback).

---

## 🌟 Key Features

### 🛍️ Shopper Experience
*   **AliExpress-Inspired Visuals**: Features custom hero slider promotions, horizontal flash deals with active countdown timers, and grid structures.
*   **Intelligent Product Search**: Instantly filters products via a debounced search (500ms delay to prevent server overload) alongside sorting criteria (price, newest, popularity).
*   **Interactive Product Details**: Modal dialogs displaying multi-image zoom galleries, verified seller cards, rating distribution graphs, real-time reviews, and quick-purchase actions.
*   **Persistent Wishlists & Carts**: Local guest storage automatically synchronizes with server-side profiles once authenticated.

### 💳 Ethiopian Payment System (Chapa Gateway)
*   **Secure Redirect Checkout**: Offloads sensitive transaction input safely to Chapa’s hosted form.
*   **Comprehensive Birr Support**: Accepts CBE Birr, TeleBirr, M-Pesa, Amole, and direct bank transfers.
*   **Coupon Code System**: Apply codes such as `WELCOME` (15% off) or `SAVE500` (500 ETB off).
*   **Strict Address Protection**: Validates shipping details prior to payment to ensure delivery addresses are secure.

### ⚙️ Automated Dual-Database Architecture
*   **Hybrid Database System**: Upon startup, the backend automatically attempts to connect to a **MongoDB** cluster. 
*   **Zero-Config SQLite Fallback**: If MongoDB is unavailable or offline, the server instantly prints a console alert and falls back to a local SQLite database (`server/data/merkato.db`).
*   **Database Adapter Pattern**: Keeps query logic identical across routes regardless of the active database.

### 👤 Multi-Vendor Capabilities
*   **Seller Application**: Buyers can apply to become verified sellers directly from the frontend.
*   **Ad & Listing Creator**: Allows verified merchants to post products complete with automated image watermarking to protect intellectual property.
*   **Direct Messaging**: Direct communication channels between buyers and sellers.

### 📊 Administrative Dashboard
*   **Live Metrics Tracking**: Displays real-time charts counting users, orders, product stock, and gross revenue in ETB.
*   **Moderation Panel**: Allows administrators to adjust user roles, ban/restrict abusive profiles, update shipping states, and resolve customer complaints.

---

## 🧪 Pre-Seeded Test Accounts

Use these pre-configured credentials to inspect the different roles:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@merkato.et` | `Admin@123` | Full DB control, statistics, seller review, bans |
| **Buyer** | `buyer@merkato.et` | `Buyer@123` | Cart, wishlist, profile, address geolocation |
| **Seller** | `info@addiselectronics.et` | `Seller@123` | Manage custom products, chat with customers |

---

## 🚀 Quick Start Guide

### 1. Pre-requisites
*   [Node.js](https://nodejs.org/) (Version 18 or higher recommended)
*   Local MongoDB service (Optional; falls back to SQLite automatically if offline)

### 2. Installation
Clone the repository and install packages:
```bash
git clone <repository-url>
cd my-react-app
npm install
```

### 3. Backend Variables Setup
Create a `.env` configuration file inside the server directory:
```bash
cp server/.env.example server/.env
```
Open `server/.env` and insert your JWT credentials and Chapa keys:
```env
PORT=5000
JWT_SECRET=merkato_jwt_secret_dev_2026
JWT_REFRESH_SECRET=merkato_refresh_secret_dev_2026

# Paste your Chapa developer API test key here:
CHAPA_SECRET_KEY=CHASECK_TEST-your_test_key_here
```

### 4. Seed the Database
Initialize the database schemas and populate product/user catalog:
```bash
cd server
npm run seed
```
*(The seed utility will auto-detect whether your MongoDB is running and seed it, otherwise it seeds the SQLite DB)*

### 5. Running the Application (Detailed Step-by-Step)

To run this full-stack application, you must keep **two terminal windows** open simultaneously: one for the backend server and one for the frontend UI.

#### 📁 Step A: Launch the Backend API Server
1. Open a terminal shell (VS Code terminal, PowerShell, or Command Prompt).
2. Enter the `server` directory:
   ```bash
   cd server
   ```
3. Start the watch server process:
   ```bash
   npm run dev
   ```
4. Observe the console logs. It will show a connection log verifying whether it linked to MongoDB or initialized SQLite, ending with a box indicating the backend is running on `http://localhost:5000`.

#### 💻 Step B: Launch the Frontend Client
1. Open a **new, separate terminal window** (leaving the backend terminal running).
2. Navigate to the **root directory** of the project (`my-react-app`).
3. Start the Vite server:
   ```bash
   npm run dev
   ```
4. It will compile your assets and display a local access link, usually:
   ```text
     ➜  Local:   http://localhost:5173/
   ```
5. Open your web browser and navigate to **http://localhost:5173** to access the storefront.


---

## 📁 Technical Folder Structure

```text
my-react-app/
├── src/                        # React Frontend Application
│   ├── components/             # Reusable UI Components
│   │   ├── AdminDashboard.jsx  # Admin reports and user roles manager
│   │   ├── Cart.jsx            # Cart items & checkout validation
│   │   ├── Home.jsx            # AliExpress grid layout & carousels
│   │   └── ProductDetail.jsx   # Product specifications and reviews
│   ├── context/                # Contexts for global state management
│   │   ├── AuthContext.jsx     # Handles authentication and cookies/localstorage
│   │   └── CartContext.jsx     # Controls shopping cart states and backend synch
│   ├── services/               # API connection layer
│   │   ├── api.js              # Intercepted Axios requests (handles token refreshes)
│   │   └── socket.js           # Websocket configuration for notifications
│   └── App.jsx                 # Entry point with route handling
├── server/                     # Node.js + Express Backend
│   ├── config/                 # DB connections & Adapter
│   │   ├── dbAdapter.js        # MongoDB ↔ SQLite unified adapter
│   │   └── sqlite.js           # Schema builder and DB initializer
│   ├── middleware/             # Security limits, validation & session checks
│   ├── models/                 # Database schema templates (Mongoose)
│   ├── routes/                 # Express API endpoints
│   ├── seeds/                  # Seed dataset for developers
│   └── server.js               # Entry point of the Express API server
```

---

## 📄 License
This project is licensed under the MIT License. Developed for academic purposes.
