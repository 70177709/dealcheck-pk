import mongoose from "mongoose";
import { ensureDemoUserAndAudits } from "../lib/demoSeed.js";
import { loadEnvFiles } from "./envLoader.mjs";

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
