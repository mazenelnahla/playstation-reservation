import crypto from "crypto";
import fs from "node:fs";
import { DAY_MS } from "../server/utils/licenseCrypto.js";

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

// Support `--code REQ-MONTHLY-XXXX` or positional `REQ-MONTHLY-XXXX`
const positionalCode = args.find((a) => !a.startsWith("--") && a.toUpperCase().startsWith("REQ-"));
const requestCode = getArg("code", positionalCode || "");

let parsedPlan = "";
let parsedMachine = "";
if (requestCode) {
  const match = requestCode.trim().match(/^REQ-([A-Z]+)-(.+)$/i);
  if (match) {
    const rawPlan = match[1].toLowerCase();
    parsedPlan = rawPlan.charAt(0).toUpperCase() + rawPlan.slice(1);
    parsedMachine = match[2].trim().toUpperCase();
  }
}

const plan = getArg("plan", parsedPlan || "Monthly");
const planDefaults = {
  weekly: 7,
  monthly: 30,
  yearly: 365,
  lifetime: 0,
};
const defaultDays = planDefaults[plan.toLowerCase()] ?? 30;
const days = Number(getArg("days", String(defaultDays)));
const customer = getArg("customer", "");
const machine = getArg("machine", parsedMachine);

const startArg = getArg("start", "");
const start = startArg ? Date.parse(startArg) : Date.now();
const end = days === 0 ? null : start + days * DAY_MS;
const privateKeyPath = process.env.LICENSE_PRIVATE_KEY_FILE;

if (!privateKeyPath) {
  console.error("Set LICENSE_PRIVATE_KEY_FILE to the issuer's Ed25519 private PEM file.");
  process.exit(1);
}
if (!Number.isSafeInteger(days) || days < 0 || !Number.isFinite(start) ||
    (end !== null && !Number.isFinite(new Date(end).getTime()))) {
  console.error("Provide a valid start date and a non-negative whole number of days.");
  process.exit(1);
}

const payload = {
  p: plan,
  start,
  end,
};

if (customer) payload.c = customer;
if (machine) payload.m = machine.trim().toUpperCase();

const privateKey = crypto.createPrivateKey(fs.readFileSync(privateKeyPath));
if (privateKey.asymmetricKeyType !== "ed25519") {
  throw new Error("The license signing key must be Ed25519");
}
const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
const signedData = `PS2.${encoded}`;
const signature = crypto.sign(null, Buffer.from(signedData), privateKey).toString("base64url");
const key = `${signedData}.${signature}`;

console.log("\n=== PlayStation Lounge Subscription License ===");
console.log(`Plan:     ${payload.p}`);
console.log(`Starts:   ${new Date(start).toISOString()}`);
console.log(`Expires:  ${end === null ? "Lifetime" : new Date(end).toISOString()}`);
if (payload.c) console.log(`Customer: ${payload.c}`);
if (payload.m) console.log(`Machine:  ${payload.m}`);
console.log(`\nLicense Key:\n${key}\n`);
