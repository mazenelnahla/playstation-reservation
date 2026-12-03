import crypto from "crypto";
import { signLicensePayload } from "../server/utils/licenseCrypto.js";

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

const plan = getArg("plan", "Monthly");
const planDefaults = {
  weekly: 7,
  monthly: 30,
  yearly: 365,
  lifetime: 0,
};
const defaultDays = planDefaults[plan.toLowerCase()] ?? 30;
const days = Number(getArg("days", String(defaultDays)));
const customer = getArg("customer", "");
const machine = getArg("machine", "");

const payload = {
  k: crypto.randomBytes(4).toString("hex").toUpperCase(),
  p: plan,
  d: Number.isFinite(days) ? days : 30,
  iat: Date.now(),
};

if (customer) payload.c = customer;
if (machine) payload.m = machine.trim().toUpperCase();

const key = signLicensePayload(payload);
console.log("\n=== PlayStation Lounge Subscription License ===");
console.log(`Plan:     ${payload.p}`);
console.log(`Duration: ${payload.d === 0 ? "Lifetime" : `${payload.d} days`}`);
if (payload.c) console.log(`Customer: ${payload.c}`);
if (payload.m) console.log(`Machine:  ${payload.m}`);
console.log(`\nLicense Key:\n${key}\n`);
