# PlayStation Lounge

Run a gaming lounge from one dashboard. Staff can start timed sessions, add café orders, track overdue stations, and print itemized receipts. Administrators manage staff accounts, station categories, hourly rates, and overtime pricing.

The app runs in a browser or as a Windows desktop application. It supports English and right-to-left Arabic, optional Arabic-Indic numerals, and light and dark themes.

[Product tour](#product-tour) · [Local development](#local-development) · [Windows installer](#windows-x64-installer) · [Subscription licenses](#subscription-licenses)

![Dashboard showing six live sessions, a five-minute warning, an overdue station, and daily revenue](screenshots/dashboard.png)

## Product tour

These screenshots were captured in Chrome from the production build using a fictional venue and sample records. Expand a section to see the full screen.

<details>
<summary><strong>Session alerts and checkout</strong></summary>

The notification bell lists overdue sessions first. Staff can mute the chime or enable browser notifications. At checkout, review the time charge, overtime, and café items before printing the receipt or ending the session.

<p align="center">
  <img src="screenshots/mobile.png" width="265" alt="Mobile alerts showing one overdue station and another with three minutes left">
</p>

![Checkout for a VIP room with two iced coffees, water, and a total of 160 EGP](screenshots/receipt.png)

</details>

<details>
<summary><strong>Finance and session history</strong></summary>

Choose a reporting month, inspect revenue by staff member, or search for a customer or station. Open a column filter to sort or narrow the results.

![Finance and History with daily and monthly totals above the session archive](screenshots/reports.png)

</details>

<details>
<summary><strong>Station setup and pricing</strong></summary>

Add a station, assign a category, and set the hourly charge. Overtime can use the hourly rate divided by 60, a fixed amount per minute, or a multiplier.

![Admin settings with eight stations, four hourly rates, and the overtime pricing selector](screenshots/admin.png)

</details>

<details>
<summary><strong>Equipment maintenance</strong></summary>

Record a repair, its cost, and the affected device. Use the Status column to switch between all, down, and fixed devices.

![Maintenance dashboard with repair expenses, device status, and repair notes](screenshots/maintenance.png)

</details>

<details>
<summary><strong>Arabic interface</strong></summary>

Choose Arabic in Profile Settings to move navigation to the right. The optional numeral setting changes how counts, timers, and prices appear.

![Arabic dashboard in light mode with right-to-left navigation and Arabic-Indic numerals](screenshots/arabic.png)

</details>

## Local development

Use Node.js 24 and npm. The React and TypeScript client runs on Vite. The Express API stores data in SQLite using `better-sqlite3`.

From the repository root, install the locked dependencies and start both services on macOS or Linux.

```sh
npm ci
npm start
```

On Windows, run `npm run server` and `npm run dev` in separate terminals after installation. Open [localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the [Express server](http://localhost:3001).

- **First run** — Open the app from the development machine, select a language, enter the venue names, and create your administrator account. Activate the installation with a valid subscription, then add your stations in Admin settings.
- **Data location** — Development uses `data/` by default. Set `PLAYSTATION_DATA_DIR` before starting the server to use a separate directory.
- **Ports** — If you change the API port using `PORT`, update the proxy target in [vite.config.ts](vite.config.ts) as well.

| Command | Purpose |
| --- | --- |
| `npm run server` | Start the Express API only |
| `npm run dev` | Start the Vite client only |
| `npm run electron` | Open the desktop shell while both development services are running |
| `npx tsc --noEmit` | Check TypeScript without generating files |
| `npm run build` | Build the web client into `dist/` |
| `npm run electron:build` | Build the Windows x64 installer into `release/` |

## Windows x64 installer

1. On the build machine, run `npm ci` followed by `npm run electron:build`.
2. Distribute `release/PlayStation-Lounge-Setup-<version>-x64.exe`. The installer includes Electron, the local server, and SQLite.
3. Launch the app and enter the venue name in English and Arabic. Optionally select a PNG, JPEG, or ICO logo. Create the first administrator account if prompted. Existing installations retain their accounts.
4. Select a subscription plan, send the request code to the seller, and enter the returned license key. Sign in with the administrator account.

New installations start with an empty database. Add your stations in **Admin settings** after signing in.

Administrators can later change both names under **Admin settings → System & License → App name**. Enter the administrator password to save.

Closing the Windows app window keeps session alerts running in the notification area. Double-click the tray icon to reopen it. Choose **Close app** from the tray menu or taskbar Jump List to exit completely.

### Backups and updates

> **Back up before uninstalling.** The Windows uninstaller deletes the current user's app data, including accounts, records, branding, and subscription information. Installing an update preserves the data.

Exit the app completely and copy the entire `%APPDATA%\PlayStation Lounge\data` folder to a safe location. To move a previous development installation to the desktop app on the same machine, retain both `data.db` and `machine.id`. Back up the destination folder before replacing files.

## Subscription licenses

The app server includes the seller's public verification key in `server/utils/licensePublicKey.js`. Ship it as part of the app. Customers enter the license code in the app and need no separate key file or environment variable.

On the seller device, run `npm start` in the separate `license-generator` folder and open `http://127.0.0.1:3000`. Keep `license-private.pem` backed up on the seller side and outside client distributions. The seller can paste the customer's request code and send back the generated PS2 code.

The subscription starts at issuance by default. The seller can choose a start date and duration. A duration of zero gives lifetime access. Re-entering a key keeps its signed expiry.

Existing PS1 licenses require a PS2 replacement. Use trusted subscription records to recover the original start and term before reissuing.
