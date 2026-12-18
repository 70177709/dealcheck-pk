import bcrypt from "bcryptjs";
import User from "../models/User.js";
import ListingAudit from "../models/ListingAudit.js";
import { buildDemoAudits, DEMO_USER_CONFIG } from "./demoData.js";

export async function ensureDemoUserAndAudits() {
  let user = await User.findOne({ email: DEMO_USER_CONFIG.email });

  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_USER_CONFIG.password, 10);
    user = await User.create({
      name: DEMO_USER_CONFIG.name,
      email: DEMO_USER_CONFIG.email,
      passwordHash,
      city: DEMO_USER_CONFIG.city,
      preferredLanguage: DEMO_USER_CONFIG.preferredLanguage,
    });
  }

  const existingAuditsCount = await ListingAudit.countDocuments({
    userId: user._id,
  });

  let seededAuditsCount = 0;
  if (existingAuditsCount === 0) {
    const sampleDocs = buildDemoAudits(user._id);
    await ListingAudit.insertMany(sampleDocs);
    seededAuditsCount = sampleDocs.length;
  }

  return {
    user,
    seededAuditsCount,
    totalAuditsCount: existingAuditsCount || seededAuditsCount,
  };
}
