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

  const sampleDocs = buildDemoAudits(user._id);
  let seededAuditsCount = 0;

  if (existingAuditsCount === 0) {
    await ListingAudit.insertMany(sampleDocs);
    seededAuditsCount = sampleDocs.length;
  } else {
    // Backfill Phase 5 fields on existing demo audits if missing
    for (const sample of sampleDocs) {
      const existing = await ListingAudit.findOne({
        userId: user._id,
        title: sample.title,
      });
      if (!existing) continue;

      const setPayload = {};
      if (!existing.audit?.scoreBreakdown && sample.audit?.scoreBreakdown) {
        setPayload["audit.scoreBreakdown"] = sample.audit.scoreBreakdown;
      }
      if (!existing.audit?.landedCost && sample.audit?.landedCost) {
        setPayload["audit.landedCost"] = sample.audit.landedCost;
      }
      if (!existing.marketGrounded && sample.marketGrounded) {
        setPayload.marketGrounded = sample.marketGrounded;
        setPayload.marketGroundingNote = sample.marketGroundingNote || "";
        setPayload.marketSources = sample.marketSources || [];
      }
      if (
        (!existing.negotiationHistory ||
          existing.negotiationHistory.length === 0) &&
        sample.negotiationHistory?.length > 0
      ) {
        setPayload.negotiationHistory = sample.negotiationHistory;
      }

      if (Object.keys(setPayload).length > 0) {
        await ListingAudit.updateOne(
          { _id: existing._id },
          { $set: setPayload }
        );
      }
    }
  }

  return {
    user,
    seededAuditsCount,
    totalAuditsCount: existingAuditsCount || seededAuditsCount,
  };
}
