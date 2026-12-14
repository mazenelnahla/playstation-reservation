import express from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { getDb, normalizeLogin } from "../db.js";

export function getVenue() {
  return getDb().prepare("SELECT nameEn, nameAr, icon FROM venueSettings WHERE id = 1").get();
}

export function createSetupRouter(onVenueConfigured, { allowVenueSetupWithAdmin = true } = {}) {
  const router = express.Router();
  const db = getDb();
  const hasAdmin = () => Boolean(db.prepare("SELECT 1 FROM users WHERE isAdmin = 1 LIMIT 1").get());

  router.get("/", (_req, res) => {
    const venue = getVenue();
    const needsAdmin = !hasAdmin();
    if (!venue && !needsAdmin && !allowVenueSetupWithAdmin) return res.sendStatus(404);
    res.json({
      venue: venue && {
        nameEn: venue.nameEn,
        nameAr: venue.nameAr,
        logoUrl: venue.icon ? "/api/setup/icon" : undefined,
      },
      needsAdmin,
    });
  });

  router.get("/icon", (_req, res) => {
    const icon = getVenue()?.icon;
    if (!icon) return res.sendStatus(404);
    res.type("png").send(icon);
  });

  router.post("/", express.json({ limit: "2mb" }), async (req, res) => {
    if (getVenue()) return res.sendStatus(409);
    if (!allowVenueSetupWithAdmin && hasAdmin()) return res.sendStatus(409);

    const { nameEn, nameAr, username, password, icon } = req.body ?? {};
    if (![nameEn, nameAr].every((name) => typeof name === "string" && name.trim() && name.length <= 100)) {
      return res.status(400).json({ error: "Enter both venue names (up to 100 characters each)." });
    }

    const logo = typeof icon === "string" ? Buffer.from(icon, "base64") : null;
    if (icon && (!logo || logo.length > 1024 * 1024 || !logo.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))) {
      return res.status(400).json({ error: "Choose a valid venue icon." });
    }

    let passwordHash;
    if (!hasAdmin()) {
      if (typeof username !== "string" || !/^\S{1,80}$/u.test(username.trim()) ||
          typeof password !== "string" || password.length < 8 || bcrypt.truncates(password)) {
        return res.status(400).json({ error: "Enter a username without spaces and a password of at least 8 characters and at most 72 UTF-8 bytes." });
      }
      passwordHash = await bcrypt.hash(password, 10);
    }

    const save = db.transaction(() => {
      if (getVenue()) return "Setup is already complete.";
      if (hasAdmin()) {
        if (!allowVenueSetupWithAdmin) return "Setup is already complete.";
      } else {
        if (!passwordHash) return "Enter administrator credentials.";
        const login = normalizeLogin(username);
        if (db.prepare("SELECT 1 FROM users WHERE normalize_login(email) = ?").get(login)) {
          return "That username is already in use.";
        }
        const now = new Date().toISOString();
        db.prepare(
          "INSERT INTO users (id, email, name, password, isAdmin, createdAt, updatedAt) VALUES (?, ?, ?, ?, 1, ?, ?)"
        ).run(randomUUID(), login, username.trim(), passwordHash, now, now);
      }

      db.prepare("INSERT INTO venueSettings (id, nameEn, nameAr, icon) VALUES (1, ?, ?, ?)")
        .run(nameEn.trim(), nameAr.trim(), logo);
      return null;
    });

    const error = save.immediate();
    if (error) return res.status(409).json({ error });
    onVenueConfigured?.(getVenue());
    res.sendStatus(204);
  });

  return router;
}
