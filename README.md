# 🎮 PlayStation Lounge & Reservation Management System

A full-featured, professional management and point-of-sale system built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and an **Express / SQLite backend** (with **Electron** desktop support), designed specifically for PlayStation gaming halls, lounges, and gaming cafes.

---

## 🖼️ Application Screenshots

### 📊 Live Gaming Lounge Dashboard
![Gaming Lounge Dashboard](./screenshots/dashboard.png)

### 📈 Records & Printable Landscape Analytics
![Records & Analytics](./screenshots/reports.png)

---

## ✨ Key Features

- **🎮 Real-Time Active Sessions Tracker**:
  - Live per-second countdown timers.
  - Audio and visual alerts when 5 minutes remain.
  - Automatic overdue detection and customizable delay penalty calculations.

- **🍿 Snacks, Drinks & Orders System**:
  - Attach snacks and cafeteria items directly to active sessions or sales logs.
  - Track order quantities, itemized totals, and session receipts.

- **🏷️ Dynamic Station & Device Management**:
  - Full support for PS5, PS4, VIP Rooms, VR, and custom station categories.
  - Custom hourly rates per device type with admin configuration.

- **🔧 Maintenance & Device Status Tracking**:
  - Log station repairs, technician notes, maintenance costs, and active device tracking.

- **📄 Printable Receipts & Landscape Reports**:
  - Detailed session receipt modals with Arabic/English print styles.
  - Export custom-filtered session logs and records to A4 landscape reports ready for printing.

- **🌐 Multilingual & Theme Support**:
  - Full Arabic (RTL) & English (LTR) language toggle.
  - Dark & Light theme switcher.

- **💾 Dual Storage & Desktop Support**:
  - Express + SQLite (`better-sqlite3`) backend for persistence.
  - Desktop-ready with **Electron** packaging support.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React
- **Backend / DB**: Node.js, Express, SQLite3 (`better-sqlite3`)
- **Desktop**: Electron, Electron Builder
- **Utilities**: `date-fns`, `uuid`, `clsx`, `tailwind-merge`

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Run Application (Full Stack: Client + Server)

```bash
npm start
# or
npm run dev:full
```

- **Client**: Runs on `http://localhost:5173`
- **Server**: Runs on `http://localhost:5000`

### Additional Scripts

- `npm start` / `npm run start` — Launch both the Express server & Vite client concurrently
- `npm run dev:full` — Launch both backend & frontend servers
- `npm run dev` — Launch Vite development server only
- `npm run server` — Launch Express backend server only
- `npm run electron:dev` — Launch with Electron desktop wrapper in development
- `npm run build` — Build web production bundle
- `npm run electron:build` — Build the Windows x64 installer

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## Windows x64 installer

Run `npm ci` and `npm run electron:build` on the build machine. Distribute `release/PlayStation-Lounge-Setup-0.0.2-x64.exe` to customers. It includes the desktop runtime, local server, and Windows x64 SQLite binary. Leave the launch option selected on the installer’s Finish screen to open venue setup. Enter the venue name in English and Arabic, choose an optional PNG, JPEG, or ICO image, and create the initial administrator username and password. After saving, use the app’s request code to obtain a license, then sign in with the credentials you chose. Existing installations with an administrator keep their existing accounts and only ask for branding if it has not been configured.

The installed app stores its database and machine ID under `%APPDATA%\PlayStation Lounge\data`. For a previous development installation, copy the existing `data.db` and `machine.id` there while the app is closed to retain records and machine-bound licenses.

Uninstalling with the current installer’s uninstaller deletes the current Windows user’s local app data, including records, accounts, venue branding, and license data. Back up the data folder before uninstalling if you need to keep it. Installing an update preserves this data.

Closing the Windows app window sends it to the notification area, where session alerts continue. Double-click its tray icon to reopen it. Use **Close app** in the tray menu or the taskbar Jump List to exit completely. Windows also displays its own **Close window** menu item, which hides the window like the title-bar close button.

## Subscription licenses

The app server includes the seller's public verification key in `server/utils/licensePublicKey.js`. Ship it as part of the app. Customers enter the license code in the app and need no separate key file or environment variable.

On the seller device, run `npm start` in the separate `license-generator` folder and open `http://127.0.0.1:3000`. Keep `license-private.pem` backed up on the seller side and outside client distributions. The seller can paste the customer's request code and send back the generated PS2 code.

The subscription starts at issuance by default. The seller can choose a start date and duration. A duration of zero gives lifetime access. Re-entering a key keeps its signed expiry.

Existing PS1 licenses require a PS2 replacement. Use trusted subscription records to recover the original start and term before reissuing.
