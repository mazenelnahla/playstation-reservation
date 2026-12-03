import "dotenv/config";
import express from "express";
import cors from "cors";
import { dbPath, checkIsDbInitialized, initializeDatabase } from "./db.js";
import { licenseGuardMiddleware } from "./middleware/licenseGuard.js";

import dbRouter from "./routes/db.js";
import licenseRouter from "./routes/license.js";
import sessionsRouter from "./routes/sessions.js";
import stationsRouter from "./routes/stations.js";
import menuRouter from "./routes/menu.js";
import ordersRouter from "./routes/orders.js";
import maintenanceRouter from "./routes/maintenance.js";
import resetsRouter from "./routes/resets.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import adminRouter from "./routes/admin.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes exempt from DB initialization lock
app.use("/api/db", dbRouter);

// Auto-initialize database on startup if missing
if (!checkIsDbInitialized()) {
  await initializeDatabase();
}

// License routes (exempt from license guard)
app.use("/api/license", licenseRouter);

// Subscription license guard middleware
app.use(licenseGuardMiddleware);

// API Routes
app.use("/api", sessionsRouter);
app.use("/api", stationsRouter);
app.use("/api/menu", menuRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/maintenance", maintenanceRouter);
app.use("/api/resets", resetsRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/admin", adminRouter);

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📁 Database: ${dbPath}`);
});
