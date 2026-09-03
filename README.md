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
- `npm run electron:build` — Package desktop application with Electron Builder

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
