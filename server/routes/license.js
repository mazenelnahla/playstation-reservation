import express from "express";
import { getDb } from "../db.js";
import { getMachineId, verifyLicenseKey } from "../utils/licenseCrypto.js";

const router = express.Router();

export function getLicenseStatus() {
  const machineId = getMachineId();
  const db = getDb();
  const row = db.prepare("SELECT * FROM app_license WHERE id = 1").get();

  if (!row || !row.licenseKey || !row.licenseKey.trim()) {
    return {
      licensed: false,
      status: "missing",
      machineId,
    };
  }

  const verification = verifyLicenseKey(row.licenseKey, machineId);
  if (!verification.valid) {
    return {
      licensed: false,
      status: verification.reason?.toLowerCase().includes("expired") ? "expired" : "missing",
      machineId,
    };
  }

  const now = Date.now();
  const expiresMs = row.expiresAt ? new Date(row.expiresAt).getTime() : null;
  const isExpired = expiresMs !== null && expiresMs <= now;
  const daysRemaining =
    expiresMs !== null
      ? Math.max(0, Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)))
      : null;

  return {
    licensed: !isExpired && row.status === "active",
    status: isExpired ? "expired" : row.status,
    machineId,
    planName: row.planName,
    customerName: row.customerName || undefined,
    activatedAt: row.activatedAt,
    expiresAt: row.expiresAt,
    daysRemaining,
  };
}

router.get("/status", (_req, res) => {
  try {
    res.json(getLicenseStatus());
  } catch (err) {
    console.error("License status error:", err);
    res.status(500).json({ error: "Failed to check license status" });
  }
});

router.post("/activate", (req, res) => {
  try {
    const { licenseKey } = req.body || {};
    const machineId = getMachineId();
    const result = verifyLicenseKey(licenseKey, machineId);

    if (!result.valid) {
      return res.status(400).json({ error: result.reason });
    }

    const { payload } = result;
    const now = new Date();
    const expiresAt =
      payload.d > 0
        ? new Date(now.getTime() + payload.d * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const db = getDb();
    db.prepare(
      `INSERT INTO app_license (id, licenseKey, planName, customerName, machineId, activatedAt, expiresAt, status)
       VALUES (1, ?, ?, ?, ?, ?, ?, 'active')
       ON CONFLICT(id) DO UPDATE SET
         licenseKey = excluded.licenseKey,
         planName = excluded.planName,
         customerName = excluded.customerName,
         machineId = excluded.machineId,
         activatedAt = excluded.activatedAt,
         expiresAt = excluded.expiresAt,
         status = 'active'`
    ).run(
      licenseKey.trim(),
      payload.p,
      payload.c || null,
      payload.m || machineId,
      now.toISOString(),
      expiresAt
    );

    res.json(getLicenseStatus());
  } catch (err) {
    console.error("License activation error:", err);
    res.status(500).json({ error: "Failed to activate license" });
  }
});

export default router;
