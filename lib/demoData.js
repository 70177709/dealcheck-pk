export const DEMO_USER_CONFIG = {
  name: "Ahsan Raza",
  email: "demo@dealcheck.pk",
  password: "DemoPass123!",
  city: "Lahore",
  preferredLanguage: "en",
};

function daysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date;
}

export function buildDemoAudits(userId) {
  return [
    {
      userId,
      category: "phone",
      title: "iPhone 15 Pro 256GB Natural Titanium - Urgent Sale",
      askingPricePkr: 245000,
      userBudgetPkr: 250000,
      language: "en",
      imageCount: 0,
      hasAudio: false,
      audioTranscript: "",
      rawText:
        "iPhone 15 Pro 256GB Natural Titanium 10/10 lush condition, battery health 100%, JV chip included works on all sims smoothly, non PTA. Kit only no box. Leaving for Dubai tomorrow so urgent sale, only serious buyers message, first come first served.",
      extraction: {
        itemModel: "Apple iPhone 15 Pro 256GB (JV / Non-PTA)",
        conditionSummary:
          "Claimed 10/10 condition with 100% battery health; kit only without original box.",
        detectedTraps: [
          "JV chip / sim-locked unit",
          "Non-PTA unpaid FBR tax burden",
          "100% battery health on used flagship (possible boosted battery)",
          "No original box (kit only)",
          "Urgent travel deadline ('leaving for Dubai tomorrow')",
        ],
        visualFindings: [],
        ptaOrDocStatus: "Non-PTA and JV sim-locked (chip dependent)",
        missingDetails: [
          "Carrier lock origin",
          "Battery cycle count and 3uTools report",
          "True Tone / Face ID / display originality check",
          "CNIC & purchase receipt",
        ],
        sellerUrgencySignal:
          "High urgency — claims leaving for Dubai tomorrow to rush buyer.",
      },
      audit: {
        dealScore: 28,
        riskLevel: "high",
        verdict: "High Risk",
        fairPriceMinPkr: 175000,
        fairPriceMaxPkr: 195000,
        budgetFitNote:
          "Asking PKR 245,000 is within your PKR 250,000 budget on paper, but grossly overpriced for a JV non-PTA unit (plus ~PKR 135k+ PTA tax if ever approved).",
        scoreBreakdown: {
          priceFairness: 25,
          documentSafety: 18,
          sellerTrust: 30,
          conditionTransparency: 40,
        },
        landedCost: {
          askingPricePkr: 245000,
          hiddenCosts: [
            {
              label: "FBR / PTA Official Approval Tax (Passport vs CNIC)",
              minPkr: 120000,
              maxPkr: 148000,
              reason:
                "Non-PTA iPhone 15 Pro requires steep FBR duty (~PKR 120k on Passport, higher on CNIC), plus JV units remain carrier-locked.",
            },
            {
              label: "Original 20W USB-C Charger & Cable Buffer",
              minPkr: 6000,
              maxPkr: 9000,
              reason: "Sold as kit-only without original box or charger.",
            },
          ],
          trueLandedMinPkr: 371000,
          trueLandedMaxPkr: 402000,
          landedSummary:
            "With PTA tax and missing accessories, true landed cost exceeds PKR 371,000 — far above clean factory-unlocked PTA-approved market value.",
        },
        flags: [
          {
            severity: "high",
            title: "JV / Sim-Locked Device Sold Near Factory-Unlocked Price",
            explanation:
              "JV chips break on iOS updates and suffer signal drops in Pakistan. A JV 15 Pro 256GB trades ~PKR 50,000–65,000 below asking.",
          },
          {
            severity: "high",
            title: "Possible Boosted Battery & Missing Box",
            explanation:
              "A 100% battery claim on a used device sold as 'kit only' is a classic Hafeez Centre / Hall Road refurb sign. Verify cycle count via 3uTools.",
          },
          {
            severity: "medium",
            title: "Artificial Travel Urgency ('Leaving Tomorrow')",
            explanation:
              "Rushing buyers with an imminent flight is frequently used to skip thorough hardware and 3uTools diagnostics.",
          },
        ],
        inspectionChecklist: [
          "Check Settings > General > About > Carrier Lock — confirm if it shows SIM Locked.",
          "Connect to a laptop and run 3uTools to verify real battery cycle count and original screen/battery serials.",
          "Verify True Tone, Face ID, and test 0.5x / 3x cameras for dust or third-party lens swap.",
          "Confirm original IMEI matches SIM tray/system and verify PTA tax quote on *8484#.",
          "Meet in a well-lit public mobile market and collect a signed sale slip with seller CNIC copy.",
        ],
        whatsappCounterOffer:
          "Salam brother, I checked your iPhone 15 Pro listing. Since it is JV sim-locked, non-PTA, and kit only without box, market value is around PKR 180k–190k. If 3uTools shows all original parts, I can inspect it today in Lahore and offer PKR 185,000 cash.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "Used JV Non-PTA iPhone 15 Pro 256GB units in Lahore/Karachi typically trade around PKR 175k–195k, while official PTA FBR approval adds roughly PKR 120k–148k depending on Passport vs CNIC registration.",
      marketSources: [
        { title: "OLX Pakistan Mobile Listings", url: "https://www.olx.com.pk/mobile-phones_c1453" },
        { title: "PTA DIRBS Portal", url: "https://dirbs.pta.gov.pk/" },
      ],
      negotiationHistory: [],
      status: "skipped",
      notes: "Confirmed seller refused 3uTools check — skipped.",
      checklistProgress: [true, false, false, false, false],
      feedback: "up",
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: daysAgo(5),
    },
    {
      userId,
      category: "car",
      title: "Honda Civic Oriel 1.8 i-VTEC 2018 - Urgent Transfer",
      askingPricePkr: 4450000,
      userBudgetPkr: 4600000,
      language: "en",
      imageCount: 0,
      rawText:
        "Honda Civic Oriel 2018 white, only 38,000 km driven, minor 2-3 piece shower for fresh look, non accidental guarantee. I am army officer posted in Quetta, car is in Lahore with cousin. Send 50,000 token money via JazzCash to hold car and finalize today.",
      extraction: {
        itemModel: "Honda Civic Oriel 1.8 i-VTEC (2018)",
        conditionSummary:
          "Claims 38,000 km mileage with 2-3 panel 'shower' (repaint) and non-accidental claim.",
        detectedTraps: [
          "PKR 50,000 token-money / JazzCash advance demand",
          "Army officer out-of-city / cousin proxy story",
          "'Shower for fresh look' ambiguity (possible accident/putty)",
          "Suspiciously low 38,000 km on a 2018 sedan",
        ],
        visualFindings: [],
        ptaOrDocStatus: "Registration/smart card/original file not mentioned",
        missingDetails: [
          "Excise smart card & original file verification",
          "Biometric transfer availability from actual owner",
          "Chassis/pillar/seal paint gauge reading",
          "Auction/service history for mileage proof",
        ],
        sellerUrgencySignal:
          "High scam pressure — demands PKR 50,000 advance token today.",
      },
      audit: {
        dealScore: 19,
        riskLevel: "high",
        verdict: "High Risk",
        fairPriceMinPkr: 4200000,
        fairPriceMaxPkr: 4650000,
        budgetFitNote:
          "Price sits inside your PKR 4.6M budget, which acts as bait for an advance-fee token scam.",
        scoreBreakdown: {
          priceFairness: 60,
          documentSafety: 15,
          sellerTrust: 10,
          conditionTransparency: 25,
        },
        landedCost: {
          askingPricePkr: 4450000,
          hiddenCosts: [
            {
              label: "Punjab Excise Biometric Transfer & Smart Card",
              minPkr: 18000,
              maxPkr: 30000,
              reason:
                "Transfer fee, smart card issuance, and potential pending annual token tax.",
            },
            {
              label: "Pre-Purchase Inspection & Potential Body/Suspension Work",
              minPkr: 25000,
              maxPkr: 75000,
              reason:
                "Paint-gauge inspection plus hidden wear if odometer was reversed.",
            },
          ],
          trueLandedMinPkr: 4493000,
          trueLandedMaxPkr: 4555000,
          landedSummary:
            "Transfer and inspection add PKR 43k–105k, but the primary danger is losing PKR 50,000 immediately to an advance-fee token scam.",
        },
        flags: [
          {
            severity: "high",
            title: "Token-Money Advance Payment Scam",
            explanation:
              "Asking for PKR 50,000 via JazzCash before physical inspection combined with an 'army officer posted out of city' story is Pakistan's #1 PakWheels/OLX car scam.",
          },
          {
            severity: "high",
            title: "Possible Meter Reversal & Hidden Accident Damage",
            explanation:
              "38,000 km on an 8-year-old Civic plus 'minor shower for fresh look' often conceals odometer rollback and putty work.",
          },
          {
            severity: "medium",
            title: "Third-Party Cousin Handover & Missing Docs Info",
            explanation:
              "Without the registered owner present for NADRA biometric verification, you risk an invalid or blocked transfer.",
          },
        ],
        inspectionChecklist: [
          "NEVER send token money or bayana online before inspecting the car and owner's CNIC in person.",
          "Inspect A/B/C pillars, trunk floor, and engine bay seals with a paint depth gauge for putty or welding.",
          "Check pedal rubbers, steering wheel wear, and Honda service log to verify if 38,000 km is genuine.",
          "Verify original Excise file, smart card, and token tax status on Punjab/Sindh Excise portal and CPLC.",
          "Ensure registered owner is physically present for biometric transfer at the time of payment.",
        ],
        whatsappCounterOffer:
          "Salam, I am interested in inspecting the Civic in Lahore with a mechanic, but I do not send token money in advance. Please share the registration number for Excise verification and let me know when the registered owner can meet with original smart card and file.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "2018 Honda Civic Oriel 1.8 i-VTEC listings on PakWheels generally range between PKR 42.0 lac and PKR 46.5 lac depending on paint originality and verified mileage, plus Punjab Excise biometric transfer fees.",
      marketSources: [
        { title: "PakWheels Used Honda Civic", url: "https://www.pakwheels.com/used-cars/honda-civic/642" },
        { title: "Punjab Excise MTMIS", url: "https://mtmis.excise.punjab.gov.pk/" },
      ],
      negotiationHistory: [
        {
          sellerMessage:
            "Bhai 15k token JazzCash kar do, 3 buyers aa rahe hain, main Quetta duty par hoon cousin ko bol deta hoon car rok le.",
          tacticDetected:
            "Artificial Scarcity + Advance Token-Money Pressure",
          riskAlert: "scam_alert",
          factCheck:
            "Demanding JazzCash/EasyPaisa token money before any physical inspection while claiming to be posted out of city is a textbook Pakistani vehicle scam. Once sent, the number is blocked and no car is handed over.",
          suggestedReply:
            "Bhai main kisi bhi deal mein inspection aur original documents check kiye baghair advance token nahi bhejta. Aap cousin ko bolein kal subah Excise office ya public market mein original smart card, file aur biometric owner ke sath car dikha dein — pasand aayi to spot par payment kar doon ga.",
          walkAwayAdvice:
            "Walk away immediately and block/report the listing if the seller still insists on JazzCash token money before a face-to-face meetup.",
          createdAt: daysAgo(4),
        },
      ],
      status: "skipped",
      notes: "Classic token-money scam pattern — reported and skipped.",
      checklistProgress: [true, false, false, false, false],
      feedback: "up",
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: daysAgo(4),
    },
    {
      userId,
      category: "laptop",
      title: "Apple MacBook Air M2 13-inch 8GB/256GB Starlight Box Pack",
      askingPricePkr: 215000,
      userBudgetPkr: 225000,
      language: "en",
      imageCount: 0,
      rawText:
        "MacBook Air M2 13.6 inch Starlight, 8GB RAM 256GB SSD. Battery cycle count only 34 (99% health). Original box, serial matching, Apple 30W MagSafe charger included. Zero dents or repairs, used for university assignments in DHA Phase 5 Lahore. Face to face deal only.",
      extraction: {
        itemModel: "Apple MacBook Air 13.6\" M2 (8GB / 256GB)",
        conditionSummary:
          "Clean, gently used with 34 battery cycles (99% health) and zero dents/repairs.",
        detectedTraps: [],
        visualFindings: [],
        ptaOrDocStatus:
          "Original serial-matched box and Apple MagSafe charger included",
        missingDetails: [
          "MDM / Apple ID sign-out confirmation",
          "Original purchase invoice / AppleCare expiration date",
        ],
        sellerUrgencySignal: "None detected — insists on face-to-face inspection.",
      },
      audit: {
        dealScore: 91,
        riskLevel: "low",
        verdict: "Great Deal",
        fairPriceMinPkr: 210000,
        fairPriceMaxPkr: 235000,
        budgetFitNote:
          "PKR 215,000 sits at the sweet spot of fair Lahore market value and comfortably under your PKR 225,000 budget.",
        scoreBreakdown: {
          priceFairness: 92,
          documentSafety: 90,
          sellerTrust: 94,
          conditionTransparency: 88,
        },
        landedCost: {
          askingPricePkr: 215000,
          hiddenCosts: [],
          trueLandedMinPkr: 215000,
          trueLandedMaxPkr: 215000,
          landedSummary:
            "Original box and MagSafe charger are included with healthy battery (34 cycles), so no immediate hidden costs are expected.",
        },
        flags: [
          {
            severity: "low",
            title: "Verify MDM Enrollment Before Paying",
            explanation:
              "Even clean boxed MacBooks from imported batches should be checked in System Settings / Terminal for corporate MDM profiles.",
          },
        ],
        inspectionChecklist: [
          "Run 'profiles status -type enrollment' in Terminal to confirm zero corporate MDM lock.",
          "Check System Information > Power to verify battery cycle count matches 34 and normal condition.",
          "Verify serial number in About This Mac matches both bottom chassis and original box.",
          "Test all USB-C/MagSafe ports, True Tone display, keyboard backlight, Touch ID, and speakers.",
          "Ask seller to sign out of Apple ID / Find My Mac and perform a clean factory reset in front of you.",
        ],
        whatsappCounterOffer:
          "Salam, your MacBook Air M2 looks very clean. If MDM check and serial match clear in person at DHA Phase 5, I can pick it up today for PKR 205,000 cash.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "Box-packed used Apple MacBook Air M2 (8GB/256GB) with low battery cycles typically sells for PKR 210,000–235,000 in Lahore and Islamabad markets.",
      marketSources: [
        { title: "OLX Pakistan Laptops", url: "https://www.olx.com.pk/computers-accessories_c443" },
      ],
      negotiationHistory: [],
      status: "inspected",
      notes: "Inspected in DHA Phase 5 — MDM clean, agreed at PKR 208,000.",
      checklistProgress: [true, true, true, true, false],
      feedback: "up",
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: daysAgo(3),
    },
    {
      userId,
      category: "phone",
      title: "Samsung Galaxy S23 Ultra 12/256GB CPID Approved",
      askingPricePkr: 198000,
      userBudgetPkr: 190000,
      language: "en",
      imageCount: 0,
      rawText:
        "Samsung S23 Ultra 12GB 256GB Green, CPID approved both sims working 100%, screen clean no dot no shade, S-Pen working. Phone and fast charger only, no box. Price slightly negotiable for serious buyers in Gulberg.",
      extraction: {
        itemModel: "Samsung Galaxy S23 Ultra 12GB/256GB (CPID)",
        conditionSummary:
          "Clean AMOLED without dead pixels or shade; S-Pen functional; phone and charger only.",
        detectedTraps: [
          "CPID patched IMEI (not factory official PTA)",
          "No original box",
        ],
        visualFindings: [],
        ptaOrDocStatus:
          "CPID server-patched IMEI (unofficial PTA status)",
        missingDetails: [
          "Samsung Knox / Secure Folder / banking app status",
          "Water resistance (pressure test) & back glass seal",
          "Exact variant (USA U/U1 vs Korea vs Global)",
        ],
        sellerUrgencySignal: "None detected.",
      },
      audit: {
        dealScore: 54,
        riskLevel: "medium",
        verdict: "Overpriced",
        fairPriceMinPkr: 168000,
        fairPriceMaxPkr: 185000,
        budgetFitNote:
          "Asking PKR 198,000 is PKR 8,000 over your PKR 190,000 budget and ~PKR 15,000 above typical CPID market rates.",
        scoreBreakdown: {
          priceFairness: 46,
          documentSafety: 48,
          sellerTrust: 65,
          conditionTransparency: 58,
        },
        landedCost: {
          askingPricePkr: 198000,
          hiddenCosts: [
            {
              label: "CPID Re-Patch / Official PTA Risk Buffer",
              minPkr: 8000,
              maxPkr: 15000,
              reason:
                "If an OTA update or PTA sweep blocks the patched IMEI, re-patching or resale depreciation creates extra cost.",
            },
          ],
          trueLandedMinPkr: 206000,
          trueLandedMaxPkr: 213000,
          landedSummary:
            "Factoring CPID patch risk and missing box depreciation, effective cost reaches PKR 206k–213k.",
        },
        flags: [
          {
            severity: "medium",
            title: "CPID Patched IMEI Risks",
            explanation:
              "CPID replaces original IMEIs via server patch; future OTA updates or PTA audits can disable SIMs, and some units trip Knox / banking apps.",
          },
          {
            severity: "low",
            title: "No Original Box & Possible Resealed Frame",
            explanation:
              "Without a matching box, run a barometer/water-seal test and verify IMEI status on *8484#.",
          },
        ],
        inspectionChecklist: [
          "Dial *#0*# to test AMOLED uniformity on white/gray screens for burn-in, green line, or shade.",
          "Check *#06# IMEIs on PTA DIRBS (*8484# / DVS app) and confirm both SIMs stay stable on 4G.",
          "Test Secure Folder, Samsung Health, and a Pakistani banking app to ensure Knox isn't tripped.",
          "Test S-Pen Air Actions and 10x periscope zoom lens focus stability.",
          "Inspect back glass gaps and run a barometer sensor check for prior repairs.",
        ],
        whatsappCounterOffer:
          "Salam, I saw your S23 Ultra CPID ad. Market rate for clean kit-only CPID units without box is around PKR 175k–180k. If screen and *#0*# checks pass in Gulberg, I can close at PKR 178,000.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "CPID-patched Samsung Galaxy S23 Ultra (12/256GB) kit-only units typically trade between PKR 168,000 and PKR 185,000 in Hall Road / Hafeez Centre markets.",
      marketSources: [
        { title: "OLX Pakistan Mobile Listings", url: "https://www.olx.com.pk/mobile-phones_c1453" },
        { title: "PTA DIRBS Portal", url: "https://dirbs.pta.gov.pk/" },
      ],
      negotiationHistory: [],
      status: "watching",
      notes: "Waiting for seller reply on Gulberg meetup.",
      checklistProgress: [false, false, false, false, false],
      feedback: null,
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: daysAgo(2),
    },
    {
      userId,
      category: "car",
      title: "Toyota Corolla Altis 1.6 Automatic 2020 - First Owner",
      askingPricePkr: 4650000,
      userBudgetPkr: 4350000,
      language: "en",
      imageCount: 0,
      rawText:
        "Toyota Corolla Altis 1.6 Automatic 2020 model, Lahore registered, first owner biometric on spot, 68,000 km genuine Toyota dealership maintained. Only front bumper painted, all seals intact. Price almost final 46.5 lac.",
      extraction: {
        itemModel: "Toyota Corolla Altis 1.6 Automatic (2020)",
        conditionSummary:
          "68,000 km claimed with Toyota dealership history; bumper painted, body seals intact.",
        detectedTraps: [
          "Asking price PKR 4.65M is noticeably above market average for 2020 1.6 Altis",
        ],
        visualFindings: [],
        ptaOrDocStatus:
          "Lahore registered, first owner, biometric transfer on spot",
        missingDetails: [
          "Remaining token tax validity",
          "Tire tread life & transmission fluid service log",
          "Original book/smart card & spare key presence",
        ],
        sellerUrgencySignal: "Firm pricing ('almost final 46.5 lac').",
      },
      audit: {
        dealScore: 58,
        riskLevel: "medium",
        verdict: "Overpriced",
        fairPriceMinPkr: 4150000,
        fairPriceMaxPkr: 4400000,
        budgetFitNote:
          "Asking PKR 4,650,000 is PKR 300,000 above your PKR 4,350,000 budget and sits in Altis Grande territory.",
        scoreBreakdown: {
          priceFairness: 42,
          documentSafety: 78,
          sellerTrust: 68,
          conditionTransparency: 64,
        },
        landedCost: {
          askingPricePkr: 4650000,
          hiddenCosts: [
            {
              label: "Punjab Excise Biometric Transfer & Token Tax",
              minPkr: 16000,
              maxPkr: 25000,
              reason: "Standard 1600cc transfer fee and smart card update.",
            },
            {
              label: "Routine 70k km Service / Tire Buffer",
              minPkr: 25000,
              maxPkr: 95000,
              reason: "ATF fluid, brake pads, or tire replacement if worn.",
            },
          ],
          trueLandedMinPkr: 4691000,
          trueLandedMaxPkr: 4770000,
          landedSummary:
            "Transfer and 70k km maintenance bring all-in cost to ~PKR 4.69M–4.77M, making negotiation down to 43–44 lac essential.",
        },
        flags: [
          {
            severity: "medium",
            title: "Overpriced vs. 2020 Altis 1.6 Market Range",
            explanation:
              "Clean 2020 Altis 1.6 units in Lahore typically trade between PKR 41.5 lac and 44 lac; 46.5 lac overlaps with 1.8 Grande pricing.",
          },
          {
            severity: "low",
            title: "Verify Bumper Repaint Didn't Touch Radiator Support",
            explanation:
              "Front bumper repaints are normal in city traffic, but verify front core support and headlights for replacement dates.",
          },
        ],
        inspectionChecklist: [
          "Cross-check Toyota dealership service invoices against the 68,000 km odometer.",
          "Inspect front core support, radiator mounts, and bonnet/fender bolts for wrench marks.",
          "Verify original smart card, Excise file, spare immobilizer key, and online Punjab Excise status.",
          "Test 4-speed AT shifting smoothness from cold start and listen for suspension knocks.",
          "Inspect tire manufacturing date codes (DOT) to factor upcoming PKR 100k+ tire cost.",
        ],
        whatsappCounterOffer:
          "Salam sir, your 2020 Altis 1.6 sounds well maintained. However, market deals for 2020 1.6 AT are closing around 42.5–43.5 lac. If Toyota record and body inspection check out, my max offer with biometric today is PKR 4,325,000.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "2020 Toyota Corolla Altis 1.6 Automatic units in Lahore trade around PKR 41.5–44.0 lac; asking PKR 46.5 lac overlaps with Altis Grande 1.8 pricing.",
      marketSources: [
        { title: "PakWheels Used Corolla", url: "https://www.pakwheels.com/used-cars/toyota-corolla/688" },
      ],
      negotiationHistory: [],
      status: "messaged",
      notes: "Sent counter offer at 43.25 lac; seller considering.",
      checklistProgress: [true, true, false, false, false],
      feedback: "up",
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: daysAgo(1),
    },
    {
      userId,
      category: "laptop",
      title: "Lenovo ThinkPad T14 Gen 2 Core i5 11th Gen 16GB/512GB",
      askingPricePkr: 98000,
      userBudgetPkr: 105000,
      language: "en",
      imageCount: 0,
      rawText:
        "Lenovo ThinkPad T14 Gen 2, Core i5 11th Gen vPro, 16GB DDR4 RAM, 512GB NVMe SSD, 14 inch FHD IPS display, backlit keyboard, original Type-C 65W charger. 7 days checking warranty from shop in Hafeez Centre Lahore. Battery backup 4+ hours.",
      extraction: {
        itemModel: "Lenovo ThinkPad T14 Gen 2 (i5 11th Gen / 16GB / 512GB)",
        conditionSummary:
          "Business-class laptop with 16GB/512GB, FHD IPS, backlit keyboard, 65W USB-C charger.",
        detectedTraps: [
          "Check BIOS Computrace / Absolute Persistence lock on imported corporate ThinkPads",
        ],
        visualFindings: [],
        ptaOrDocStatus: "7-day checking warranty from Hafeez Centre shop",
        missingDetails: [
          "BIOS supervisor password & Computrace status",
          "Battery wear percentage report",
          "Exact screen panel brightness / dead pixels",
        ],
        sellerUrgencySignal: "None detected.",
      },
      audit: {
        dealScore: 84,
        riskLevel: "low",
        verdict: "Fair Price",
        fairPriceMinPkr: 92000,
        fairPriceMaxPkr: 105000,
        budgetFitNote:
          "PKR 98,000 is right in the fair market range for a 16GB/512GB T14 Gen 2 and fits well inside your PKR 105,000 budget.",
        scoreBreakdown: {
          priceFairness: 86,
          documentSafety: 80,
          sellerTrust: 84,
          conditionTransparency: 85,
        },
        landedCost: {
          askingPricePkr: 98000,
          hiddenCosts: [
            {
              label: "Optional Battery Refresh Buffer (If Wear > 25%)",
              minPkr: 0,
              maxPkr: 8500,
              reason:
                "Used corporate ThinkPads occasionally need a replacement battery within 6 months.",
            },
          ],
          trueLandedMinPkr: 98000,
          trueLandedMaxPkr: 106500,
          landedSummary:
            "Fairly priced with original 65W Type-C charger; only budget up to PKR 8,500 if batteryreport shows >25% wear.",
        },
        flags: [
          {
            severity: "medium",
            title: "Corporate BIOS / Computrace Lock Risk on Imported ThinkPads",
            explanation:
              "Imported enterprise ThinkPads in local markets occasionally carry BIOS passwords or active Computrace/Autopilot locks.",
          },
          {
            severity: "low",
            title: "Get 7-Day Warranty Terms in Writing",
            explanation:
              "Ensure the shop receipt explicitly covers motherboard, battery, and display faults.",
          },
        ],
        inspectionChecklist: [
          "Enter BIOS (F1) to confirm NO BIOS Supervisor Password and Computrace/Absolute is Disabled.",
          "Run 'powercfg /batteryreport' in Windows to check real battery full-charge vs design capacity.",
          "Inspect the 14\" FHD IPS screen on solid white/black backgrounds for pressure spots or dead pixels.",
          "Test both Thunderbolt/USB-C charging ports, webcam, fingerprint reader, and all keyboard keys.",
          "Collect a stamped shop invoice clearly listing serial number and 7-day replacement warranty.",
        ],
        whatsappCounterOffer:
          "Salam, I want to buy the ThinkPad T14 Gen 2 (16/512). If BIOS is unlocked, Computrace is disabled, and battery health is 80%+, I can pick it up today at Hafeez Centre for PKR 94,000 with stamped 7-day checking invoice.",
      },
      marketGrounded: true,
      marketGroundingNote:
        "Lenovo ThinkPad T14 Gen 2 (Core i5 11th Gen, 16GB/512GB) in Hafeez Centre / Blue Area markets sells between PKR 92,000 and PKR 105,000.",
      marketSources: [
        { title: "OLX Pakistan Laptops", url: "https://www.olx.com.pk/computers-accessories_c443" },
      ],
      negotiationHistory: [],
      status: "bought",
      notes: "Bought for PKR 94,500 after BIOS & battery report verified.",
      checklistProgress: [true, true, true, true, true],
      feedback: "up",
      modelVersion: "gemini-3.5-flash-lite",
      promptVersion: "v2",
      createdAt: new Date(),
    },
  ];
}
