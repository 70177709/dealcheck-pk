import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { ensureDemoUserAndAudits } from "../lib/demoSeed.js";

function loadEnvFiles() {
  const candidates = [".env.local", ".env"];
  for (const fileName of candidates) {
    const filePath = path.resolve(process.cwd(), fileName);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIndex = line.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = line.slice(0, eqIndex).trim();
      let val = line.slice(eqIndex + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function main() {
  loadEnvFiles();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set in environment or .env.local/.env.");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  const result = await ensureDemoUserAndAudits();
  console.log(
    `Seeded demo user (${result.user.email}). Newly inserted audits: ${result.seededAuditsCount}. Total demo audits: ${result.totalAuditsCount}.`
  );
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err?.message || err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
