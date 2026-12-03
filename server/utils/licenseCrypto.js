import crypto from "crypto";
import os from "os";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LICENSE_SECRET =
  process.env.LICENSE_SECRET || "ps-lounge-subscription-secret-2026";

export function getMachineId() {
  const dataDir = path.join(__dirname, "../../data");
  const machineFile = path.join(dataDir, "machine.id");

  try {
    if (fs.existsSync(machineFile)) {
      const saved = fs.readFileSync(machineFile, "utf8").trim();
      if (saved) return saved;
    }
  } catch {
    // ignore read errors
  }

  const nets = os.networkInterfaces();
  const macs = Object.values(nets)
    .flat()
    .filter((n) => n && !n.internal && n.mac && n.mac !== "00:00:00:00:00:00")
    .map((n) => n.mac)
    .sort()
    .join(",");

  const raw = `${os.hostname()}|${os.platform()}|${os.arch()}|${macs}`;
  const hash = crypto
    .createHash("sha256")
    .update(raw)
    .digest("hex")
    .slice(0, 16)
    .toUpperCase();
  const formatted = hash.match(/.{1,4}/g).join("-");

  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(machineFile, formatted, "utf8");
  } catch {
    // ignore write errors
  }

  return formatted;
}

export function signLicensePayload(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(encoded)
    .digest("base64url");
  return `PS1.${encoded}.${sig}`;
}

export function verifyLicenseKey(key, currentMachineId) {
  if (!key || typeof key !== "string") {
    return { valid: false, reason: "License key is required" };
  }

  const trimmed = key.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3 || parts[0] !== "PS1") {
    return { valid: false, reason: "Invalid license key format" };
  }

  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", LICENSE_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { valid: false, reason: "Invalid license signature" };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "Corrupted license payload" };
  }

  if (!payload || typeof payload.p !== "string" || typeof payload.d !== "number") {
    return { valid: false, reason: "Incomplete license data" };
  }

  if (payload.m && currentMachineId && payload.m !== currentMachineId) {
    return {
      valid: false,
      reason: "License key is bound to a different machine",
    };
  }

  return { valid: true, payload };
}
