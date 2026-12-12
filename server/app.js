import express from "express";
import { once } from "node:events";
import path from "node:path";
import cors from "cors";
import { initializeDatabase } from "./db.js";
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
import { createSetupRouter, getVenue } from "./routes/setup.js";
import adminRouter from "./routes/admin.js";

export async function startServer({ port, host, staticDir, desktopToken, onVenueConfigured }) {
  const app = express();
  app.locals.onVenueConfigured = onVenueConfigured;
  app.locals.desktop = Boolean(desktopToken);

  if (desktopToken) {
    app.use((req, res, next) => {
      if (req.get("X-Desktop-Token") !== desktopToken) {
        return res.sendStatus(403);
      }
      next();
    });
  } else {
    app.use(cors());
  }
  await initializeDatabase({ seedDefaultAdmin: !desktopToken });

  if (desktopToken) {
    let configured = Boolean(getVenue());
    app.use("/api/setup", createSetupRouter((venue) => {
      configured = true;
      onVenueConfigured?.(venue);
    }));
    app.use("/api", (_req, res, next) => {
      if (!configured) return res.status(409).json({ error: "Complete venue setup first." });
      next();
    });
  } else {
    app.get("/api/setup", (_req, res) => {
      const venue = getVenue();
      if (!venue) return res.sendStatus(404);
      res.json({ venue: { nameEn: venue.nameEn, nameAr: venue.nameAr } });
    });
  }

  app.use(express.json());

  // Routes exempt from DB initialization lock
  app.use("/api/db", dbRouter);

  // License routes (exempt from license guard)
  app.use("/api/license", licenseRouter);

  // Subscription license guard middleware
  app.use((req, res, next) => {
    if (/^\/api(?:\/|$)/i.test(req.path)) return licenseGuardMiddleware(req, res, next);
    next();
  });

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

  if (staticDir) {
    app.use("/api", (_req, res) => res.sendStatus(404));
    app.use(express.static(staticDir));
    app.get("/{*path}", (_req, res) => res.sendFile(path.join(staticDir, "index.html")));
  }

  const server = app.listen(port, host);
  await once(server, "listening");
  return server;
}
