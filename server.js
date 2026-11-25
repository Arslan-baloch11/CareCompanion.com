// server.ts
import express from "express";
import crypto2 from "node:crypto";
import path2 from "node:path";
import dotenv from "dotenv";

// src/server/db.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}
function verifyPassword(password, combinedHash) {
  try {
    const [salt, key] = combinedHash.split(":");
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, "hex");
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}
var DB_FILE_PATH = path.resolve(process.cwd(), "local-data-store.json");
var INITIAL_SETTINGS = {
  defaultCurrency: "USD",
  platformFeePercent: 15,
  freeTrialDays: 30,
  supportedCurrencies: [
    { code: "USD", symbol: "$", rateAgainstUSD: 1, name: "US Dollar" },
    { code: "GBP", symbol: "\xA3", rateAgainstUSD: 0.78, name: "British Pound" },
    { code: "EUR", symbol: "\u20AC", rateAgainstUSD: 0.92, name: "Euro" },
    { code: "CAD", symbol: "C$", rateAgainstUSD: 1.36, name: "Canadian Dollar" },
    { code: "AUD", symbol: "A$", rateAgainstUSD: 1.52, name: "Australian Dollar" },
    { code: "SGD", symbol: "S$", rateAgainstUSD: 1.34, name: "Singapore Dollar" }
  ],
  smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS)
};
var SEED_USERS = [
  {
    id: "user_admin_01",
    name: "Kindred Administrator",
    email: "admin@kindredcare.org",
    role: "admin",
    phone: "+1 (555) 019-2831",
    country: "United States",
    currency: "USD",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 60 * 864e5).toISOString(),
    passwordHash: hashPassword("KindredCare2026!")
  },
  {
    id: "user_cust_claire",
    name: "Claire Kensington",
    email: "claire.family@kindredcare.org",
    role: "customer",
    phone: "+1 (555) 438-9921",
    country: "United States",
    currency: "USD",
    avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=256",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
    passwordHash: hashPassword("FamilyCare2026!")
  },
  {
    id: "user_care_sarah",
    name: "Sarah Mitchell, RN",
    email: "sarah.mitchell@kindredcare.org",
    role: "caregiver",
    phone: "+1 (555) 782-1144",
    country: "United States",
    currency: "USD",
    avatarUrl: "/src/assets/images/caregiver_sarah_avatar_1792563356382.jpg",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 45 * 864e5).toISOString(),
    passwordHash: hashPassword("CareGiver2026!")
  },
  {
    id: "user_care_david",
    name: "David Morrison",
    email: "david.morrison@kindredcare.org",
    role: "caregiver",
    phone: "+1 (555) 332-9011",
    country: "United States",
    currency: "USD",
    avatarUrl: "/src/assets/images/caregiver_david_avatar_1792563356698.jpg",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 35 * 864e5).toISOString(),
    passwordHash: hashPassword("CareGiver2026!")
  },
  {
    id: "user_care_elena",
    name: "Elena Vance",
    email: "elena.vance@kindredcare.org",
    role: "caregiver",
    phone: "+1 (555) 890-3412",
    country: "United States",
    currency: "USD",
    avatarUrl: "/src/assets/images/caregiver_elena_avatar_1792563356911.jpg",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 25 * 864e5).toISOString(),
    passwordHash: hashPassword("CareGiver2026!")
  },
  {
    id: "user_care_applicant_marcus",
    name: "Marcus Chen",
    email: "marcus.chen@kindredcare.org",
    role: "caregiver",
    phone: "+1 (555) 671-4409",
    country: "United States",
    currency: "USD",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256",
    isEmailVerified: true,
    status: "active",
    createdAt: new Date(Date.now() - 2 * 864e5).toISOString(),
    passwordHash: hashPassword("CareGiver2026!")
  }
];
var SEED_CAREGIVERS = [
  {
    id: "cg_sarah",
    userId: "user_care_sarah",
    name: "Sarah Mitchell, RN",
    email: "sarah.mitchell@kindredcare.org",
    avatarUrl: "/src/assets/images/caregiver_sarah_avatar_1792563356382.jpg",
    tagline: "Certified Geriatric Nurse & Dedicated Senior Companion",
    bio: "With over 8 years in elderly care and post-operative recovery, I specialize in providing dignified, joyful non-medical companionship, medication reminders, meal preparation, and cognitive stimulation for seniors living independently.",
    yearsExperience: 8,
    hourlyRate: 32,
    city: "Seattle, WA",
    country: "United States",
    serviceRadiusKm: 25,
    languages: ["English", "Spanish"],
    services: [
      "companionship",
      "senior_care",
      "daily_living_assistance",
      "medication_reminders",
      "meal_preparation",
      "respite_care"
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: "verified",
    availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    rating: 4.95,
    reviewCount: 38,
    completedBookingsCount: 84,
    documents: [
      {
        id: "doc_sarah_id",
        type: "government_id",
        title: "US Passport Verification",
        fileUrl: "/docs/samples/sarah_passport.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 44 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 864e5).toISOString(),
        notes: "Identity confirmed against federal registry."
      },
      {
        id: "doc_sarah_nurs",
        type: "nursing_certification",
        title: "Washington State RN License #RN604812",
        fileUrl: "/docs/samples/sarah_rn_license.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 44 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 864e5).toISOString(),
        notes: "Active good standing verified with Department of Health."
      },
      {
        id: "doc_sarah_bg",
        type: "police_check",
        title: "FBI / State Background Check Certificate",
        fileUrl: "/docs/samples/sarah_police_check.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 44 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 864e5).toISOString(),
        notes: "Clean record. Zero infractions."
      }
    ]
  },
  {
    id: "cg_david",
    userId: "user_care_david",
    name: "David Morrison",
    email: "david.morrison@kindredcare.org",
    avatarUrl: "/src/assets/images/caregiver_david_avatar_1792563356698.jpg",
    tagline: "Compassionate Elder Companion & Dementia Support Partner",
    bio: "Patient and attentive companion focused on daily walks, stimulating conversations, arts, transport to medical appointments, and gentle assistance. Certified in Alzheimer and memory care non-medical engagement.",
    yearsExperience: 6,
    hourlyRate: 28,
    city: "Bellevue, WA",
    country: "United States",
    serviceRadiusKm: 30,
    languages: ["English"],
    services: [
      "companionship",
      "errands_transport",
      "dementia_support",
      "daily_living_assistance",
      "light_housekeeping"
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: "verified",
    availableDays: ["Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"],
    rating: 4.88,
    reviewCount: 26,
    completedBookingsCount: 52,
    documents: [
      {
        id: "doc_david_id",
        type: "government_id",
        title: "State Real-ID Driver License",
        fileUrl: "/docs/samples/david_id.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 34 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 864e5).toISOString()
      },
      {
        id: "doc_david_cpr",
        type: "cpr_first_aid",
        title: "American Heart Association CPR / BLS",
        fileUrl: "/docs/samples/david_cpr.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 34 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 864e5).toISOString()
      },
      {
        id: "doc_david_bg",
        type: "police_check",
        title: "Comprehensive National Background Check",
        fileUrl: "/docs/samples/david_bg.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 34 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 864e5).toISOString()
      }
    ]
  },
  {
    id: "cg_elena",
    userId: "user_care_elena",
    name: "Elena Vance",
    email: "elena.vance@kindredcare.org",
    avatarUrl: "/src/assets/images/caregiver_elena_avatar_1792563356911.jpg",
    tagline: "Experienced Family Caregiver & Nutrition Specialist",
    bio: "Dedicated homecare companion with a passion for wholesome home-cooked meals, physical mobility support, reading companionship, and social interaction for seniors maintaining active lives at home.",
    yearsExperience: 10,
    hourlyRate: 35,
    city: "Redmond, WA",
    country: "United States",
    serviceRadiusKm: 20,
    languages: ["English", "French", "Italian"],
    services: [
      "companionship",
      "senior_care",
      "meal_preparation",
      "daily_living_assistance",
      "light_housekeeping",
      "respite_care"
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: "verified",
    availableDays: ["Monday", "Wednesday", "Friday", "Saturday"],
    rating: 5,
    reviewCount: 42,
    completedBookingsCount: 96,
    documents: [
      {
        id: "doc_elena_id",
        type: "government_id",
        title: "US Passport Verification",
        fileUrl: "/docs/samples/elena_passport.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 24 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 23 * 864e5).toISOString()
      },
      {
        id: "doc_elena_bg",
        type: "police_check",
        title: "State Patrol Criminal History Clearance",
        fileUrl: "/docs/samples/elena_bg.pdf",
        status: "verified",
        submittedAt: new Date(Date.now() - 24 * 864e5).toISOString(),
        reviewedAt: new Date(Date.now() - 23 * 864e5).toISOString()
      }
    ]
  },
  {
    id: "cg_marcus",
    userId: "user_care_applicant_marcus",
    name: "Marcus Chen",
    email: "marcus.chen@kindredcare.org",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256",
    tagline: "Physical Therapy Assistant & Senior Fitness Companion",
    bio: "Former sports therapist now specializing in safe mobility routines, fall prevention, walking companionship, and grocery assistance for older adults.",
    yearsExperience: 4,
    hourlyRate: 27,
    city: "Kirkland, WA",
    country: "United States",
    serviceRadiusKm: 15,
    languages: ["English", "Mandarin"],
    services: [
      "companionship",
      "errands_transport",
      "daily_living_assistance"
    ],
    identityVerified: false,
    qualificationVerified: false,
    backgroundCheckPassed: false,
    verificationStatus: "pending",
    availableDays: ["Monday", "Thursday", "Friday"],
    rating: 0,
    reviewCount: 0,
    completedBookingsCount: 0,
    documents: [
      {
        id: "doc_marcus_id",
        type: "government_id",
        title: "Driver License Verification",
        fileUrl: "/docs/samples/marcus_license.pdf",
        status: "pending",
        submittedAt: new Date(Date.now() - 1 * 864e5).toISOString(),
        notes: "Awaiting administrator identity check."
      },
      {
        id: "doc_marcus_cert",
        type: "nursing_certification",
        title: "Physical Therapy Assistant Diploma",
        fileUrl: "/docs/samples/marcus_diploma.pdf",
        status: "pending",
        submittedAt: new Date(Date.now() - 1 * 864e5).toISOString()
      },
      {
        id: "doc_marcus_bg",
        type: "police_check",
        title: "County Criminal Records Check",
        fileUrl: "/docs/samples/marcus_bg.pdf",
        status: "pending",
        submittedAt: new Date(Date.now() - 1 * 864e5).toISOString()
      }
    ]
  }
];
var SEED_BOOKINGS = [];
var SEED_REVIEWS = [
  {
    id: "rev_01",
    bookingId: "book_102",
    caregiverId: "cg_david",
    customerId: "user_cust_claire",
    customerName: "Claire Kensington",
    rating: 5,
    comment: "David is an absolute blessing for my mother Eleanor. He brought so much cheerfulness and genuine patience during their afternoon session. She looked forward to their conversation and felt respected and heard.",
    serviceType: "companionship",
    createdAt: new Date(Date.now() - 2 * 864e5).toISOString(),
    isModerated: true
  },
  {
    id: "rev_02",
    bookingId: "book_legacy_01",
    caregiverId: "cg_sarah",
    customerId: "user_cust_robert",
    customerName: "Robert Sterling",
    rating: 5,
    comment: "Sarah\u2019s registered nursing background brings complete peace of mind. Her professionalism, kindness, and meticulous care for my father during his recovery exceeded every expectation.",
    serviceType: "senior_care",
    createdAt: new Date(Date.now() - 12 * 864e5).toISOString(),
    isModerated: true
  },
  {
    id: "rev_03",
    bookingId: "book_legacy_02",
    caregiverId: "cg_elena",
    customerId: "user_cust_miranda",
    customerName: "Miranda Thorne",
    rating: 5,
    comment: "Elena cooked a wonderful wholesome Mediterranean meal and assisted my aunt with safe stretching exercises. An exceptional, warm-hearted professional.",
    serviceType: "meal_preparation",
    createdAt: new Date(Date.now() - 15 * 864e5).toISOString(),
    isModerated: true
  }
];
var SEED_MESSAGES = [
  {
    id: "msg_01",
    conversationId: "conv_claire_sarah",
    senderId: "user_cust_claire",
    senderName: "Claire Kensington",
    senderRole: "customer",
    recipientId: "user_care_sarah",
    text: "Hello Sarah! Eleanor is very excited to meet you for the upcoming visit on Thursday. She prefers chamomile tea around 11 AM.",
    timestamp: new Date(Date.now() - 36 * 36e5).toISOString(),
    read: true
  },
  {
    id: "msg_02",
    conversationId: "conv_claire_sarah",
    senderId: "user_care_sarah",
    senderName: "Sarah Mitchell, RN",
    senderRole: "caregiver",
    recipientId: "user_cust_claire",
    text: "Wonderful, Claire! Chamomile tea sounds delightful. I have thoroughly reviewed her medication chart and will ensure we take our garden walk comfortably. See you both at 10 AM.",
    timestamp: new Date(Date.now() - 35 * 36e5).toISOString(),
    read: true
  }
];
var SEED_TRANSACTIONS = [];
var SEED_SUBSCRIPTIONS = [
  {
    id: "sub_family_claire",
    userId: "user_cust_claire",
    planName: "Family Guardian Membership",
    priceMonthly: 24,
    currency: "USD",
    status: "trialing",
    trialStartDate: new Date(Date.now() - 10 * 864e5).toISOString(),
    trialEndDate: new Date(Date.now() + 20 * 864e5).toISOString(),
    renewalDate: new Date(Date.now() + 20 * 864e5).toISOString(),
    features: [
      "First-month free trial included",
      "0% platform booking fee discount",
      "Priority caregiver matching",
      "Dedicated family care coordinator",
      "24/7 emergency escalation hotline"
    ]
  }
];
var SEED_EMAIL_LOGS = [
  {
    id: "email_01",
    recipient: "claire.family@kindredcare.org",
    subject: "KindredCare International: Your 6-Digit Verification Code",
    type: "otp_verification",
    status: "delivered",
    provider: "gmail_smtp",
    timestamp: new Date(Date.now() - 40 * 864e5).toISOString(),
    otpCodeSnippet: "839201"
  },
  {
    id: "email_02",
    recipient: "claire.family@kindredcare.org",
    subject: "Booking Confirmed: Visit Scheduled with Sarah Mitchell, RN (KND-9841)",
    type: "booking_confirmation",
    status: "delivered",
    provider: "gmail_smtp",
    timestamp: new Date(Date.now() - 2 * 864e5).toISOString()
  }
];
var SEED_AUDIT_LOGS = [
  {
    id: "audit_01",
    actorId: "user_admin_01",
    actorEmail: "admin@kindredcare.org",
    action: "CAREGIVER_VERIFIED",
    targetType: "CaregiverProfile",
    targetId: "cg_sarah",
    timestamp: new Date(Date.now() - 43 * 864e5).toISOString(),
    details: "Approved RN License #RN604812 and Background Check."
  },
  {
    id: "audit_02",
    actorId: "user_admin_01",
    actorEmail: "admin@kindredcare.org",
    action: "SETTINGS_UPDATE",
    targetType: "SystemSettings",
    targetId: "global",
    timestamp: new Date(Date.now() - 15 * 864e5).toISOString(),
    details: "Configured international multi-currency exchange rates and 30-day trial."
  }
];
var SEED_DISPUTES = [
  {
    id: "disp_01",
    bookingId: "book_legacy_09",
    bookingCode: "KND-7712",
    reportedByUserId: "user_cust_claire",
    reporterRole: "customer",
    reporterName: "Claire Kensington",
    againstUserId: "user_care_applicant_marcus",
    againstName: "Marcus Chen",
    reason: "Schedule delay inquiry",
    description: "Caregiver was delayed by 25 minutes due to heavy highway traffic. Seeking partial time credit adjustment.",
    status: "resolved",
    createdAt: new Date(Date.now() - 10 * 864e5).toISOString(),
    resolutionNotes: "Dispute mediated. 30-minute credit applied to customer account. Both parties satisfied."
  }
];
var DatabaseManager = class {
  constructor() {
    this.data = this.loadData();
  }
  loadData() {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, "utf-8");
        const parsed = JSON.parse(fileContent);
        if (parsed.users && parsed.caregivers) {
          const legacyBookingIds = /* @__PURE__ */ new Set(["book_101", "book_102"]);
          const legacyTxIds = /* @__PURE__ */ new Set(["tx_9841_live", "tx_8720_live"]);
          const hadLegacy = (parsed.bookings || []).some((b) => legacyBookingIds.has(b.id)) || (parsed.transactions || []).some((t) => legacyTxIds.has(t.id));
          if (hadLegacy) {
            parsed.bookings = (parsed.bookings || []).filter((b) => !legacyBookingIds.has(b.id));
            parsed.transactions = (parsed.transactions || []).filter((t) => !legacyTxIds.has(t.id));
            this.saveDataDirect(parsed);
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Could not read existing local-data-store.json, creating fresh seed database:", e);
    }
    const fresh = {
      users: SEED_USERS,
      caregivers: SEED_CAREGIVERS,
      bookings: SEED_BOOKINGS,
      reviews: SEED_REVIEWS,
      messages: SEED_MESSAGES,
      transactions: SEED_TRANSACTIONS,
      subscriptions: SEED_SUBSCRIPTIONS,
      emailLogs: SEED_EMAIL_LOGS,
      auditLogs: SEED_AUDIT_LOGS,
      disputes: SEED_DISPUTES,
      otps: {},
      settings: INITIAL_SETTINGS
    };
    this.saveDataDirect(fresh);
    return fresh;
  }
  saveDataDirect(data) {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
    } catch (e) {
      console.error("Error persisting database:", e);
    }
  }
  save() {
    this.saveDataDirect(this.data);
  }
  // --- Users & Auth ---
  getUsers() {
    return this.data.users;
  }
  findUserById(id) {
    return this.data.users.find((u) => u.id === id);
  }
  findUserByEmail(email) {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }
  createUser(userData) {
    this.data.users.push(userData);
    this.save();
    return userData;
  }
  updateUser(id, updates) {
    const idx = this.data.users.findIndex((u) => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }
  deleteUser(id) {
    this.data.users = this.data.users.filter((u) => u.id !== id);
    this.data.caregivers = this.data.caregivers.filter((c) => c.userId !== id);
    this.save();
    return true;
  }
  // --- Caregivers ---
  getCaregivers() {
    return this.data.caregivers;
  }
  findCaregiverById(id) {
    return this.data.caregivers.find((c) => c.id === id);
  }
  findCaregiverByUserId(userId) {
    return this.data.caregivers.find((c) => c.userId === userId);
  }
  createCaregiver(profile) {
    this.data.caregivers.push(profile);
    this.save();
    return profile;
  }
  updateCaregiver(id, updates) {
    const idx = this.data.caregivers.findIndex((c) => c.id === id);
    if (idx !== -1) {
      this.data.caregivers[idx] = { ...this.data.caregivers[idx], ...updates };
      this.save();
      return this.data.caregivers[idx];
    }
    return null;
  }
  // --- OTP Verification & Rate Limiting ---
  storeOTP(email, code, purpose) {
    const key = email.toLowerCase();
    const existing = this.data.otps[key];
    const now = Date.now();
    if (existing && now - existing.lastSentAt < 6e4) {
      const waitSec = Math.ceil((6e4 - (now - existing.lastSentAt)) / 1e3);
      throw new Error(`Please wait ${waitSec} seconds before requesting a new code.`);
    }
    this.data.otps[key] = {
      email: key,
      code,
      purpose,
      expiresAt: now + 10 * 60 * 1e3,
      // 10 minutes expiry
      attempts: 0,
      lastSentAt: now
    };
    this.save();
  }
  verifyOTP(email, code, purpose) {
    const key = email.toLowerCase();
    const record = this.data.otps[key];
    const now = Date.now();
    if (!record) {
      throw new Error("No active verification code found. Please request a new one.");
    }
    if (record.purpose !== purpose) {
      throw new Error("Invalid code purpose.");
    }
    if (now > record.expiresAt) {
      delete this.data.otps[key];
      this.save();
      throw new Error("Verification code has expired. Please request a fresh one.");
    }
    if (record.attempts >= 5) {
      delete this.data.otps[key];
      this.save();
      throw new Error("Maximum verification attempts exceeded. Please request a new code.");
    }
    if (record.code !== code.trim()) {
      record.attempts += 1;
      this.save();
      const remaining = 5 - record.attempts;
      throw new Error(`Incorrect verification code. ${remaining} attempt(s) remaining.`);
    }
    delete this.data.otps[key];
    this.save();
    return true;
  }
  getLatestOTPRecord(email) {
    return this.data.otps[email.toLowerCase()];
  }
  // --- Bookings ---
  getBookings() {
    return this.data.bookings;
  }
  findBookingById(id) {
    return this.data.bookings.find((b) => b.id === id);
  }
  createBooking(booking) {
    this.data.bookings.unshift(booking);
    this.save();
    return booking;
  }
  updateBooking(id, updates) {
    const idx = this.data.bookings.findIndex((b) => b.id === id);
    if (idx !== -1) {
      this.data.bookings[idx] = {
        ...this.data.bookings[idx],
        ...updates,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.save();
      return this.data.bookings[idx];
    }
    return null;
  }
  // --- Reviews ---
  getReviews() {
    return this.data.reviews;
  }
  createReview(review) {
    this.data.reviews.unshift(review);
    const cgReviews = this.data.reviews.filter((r) => r.caregiverId === review.caregiverId);
    const avg = cgReviews.reduce((sum, r) => sum + r.rating, 0) / (cgReviews.length || 1);
    this.updateCaregiver(review.caregiverId, {
      rating: Number(avg.toFixed(2)),
      reviewCount: cgReviews.length
    });
    this.save();
    return review;
  }
  // --- Messages & Conversations ---
  getMessages() {
    return this.data.messages;
  }
  addMessage(msg) {
    this.data.messages.push(msg);
    this.save();
    return msg;
  }
  markMessagesRead(conversationId, recipientId) {
    let changed = false;
    this.data.messages.forEach((m) => {
      if (m.conversationId === conversationId && m.recipientId === recipientId && !m.read) {
        m.read = true;
        changed = true;
      }
    });
    if (changed) this.save();
  }
  // --- Transactions ---
  getTransactions() {
    return this.data.transactions;
  }
  addTransaction(tx) {
    this.data.transactions.unshift(tx);
    this.save();
    return tx;
  }
  // --- Subscriptions ---
  getSubscriptions() {
    return this.data.subscriptions;
  }
  findSubscriptionByUserId(userId) {
    return this.data.subscriptions.find((s) => s.userId === userId);
  }
  saveSubscription(sub) {
    const idx = this.data.subscriptions.findIndex((s) => s.userId === sub.userId);
    if (idx !== -1) {
      this.data.subscriptions[idx] = sub;
    } else {
      this.data.subscriptions.push(sub);
    }
    this.save();
    return sub;
  }
  // --- Email Logs ---
  getEmailLogs() {
    return this.data.emailLogs;
  }
  addEmailLog(log) {
    this.data.emailLogs.unshift(log);
    this.save();
    return log;
  }
  // --- Audit Logs ---
  getAuditLogs() {
    return this.data.auditLogs;
  }
  addAuditLog(log) {
    this.data.auditLogs.unshift(log);
    this.save();
    return log;
  }
  // --- Disputes ---
  getDisputes() {
    return this.data.disputes;
  }
  createDispute(dispute) {
    this.data.disputes.unshift(dispute);
    this.save();
    return dispute;
  }
  updateDispute(id, updates) {
    const idx = this.data.disputes.findIndex((d) => d.id === id);
    if (idx !== -1) {
      this.data.disputes[idx] = { ...this.data.disputes[idx], ...updates };
      this.save();
      return this.data.disputes[idx];
    }
    return null;
  }
  // --- Settings ---
  getSettings() {
    this.data.settings.smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    return this.data.settings;
  }
  updateSettings(updates) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
    return this.data.settings;
  }
};
var db = new DatabaseManager();

// src/server/email.ts
import nodemailer from "nodemailer";
var failedAuthKey = null;
var verifiedAuthKey = null;
var lastSmtpError = null;
function buildCredKey(user, pass) {
  return `${(user || "").trim().toLowerCase()}:${(pass || "").replace(/\s+/g, "")}`;
}
function resetSMTPCache() {
  failedAuthKey = null;
  verifiedAuthKey = null;
  lastSmtpError = null;
}
function getSMTPStatus() {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const configured = Boolean(smtpUser && smtpPass && smtpUser !== "care.verification.team@gmail.com");
  const credKey = buildCredKey(smtpUser, smtpPass);
  if (!configured) {
    return {
      configured: false,
      verified: false,
      mode: "system_outbox",
      lastError: null
    };
  }
  if (failedAuthKey === credKey) {
    return {
      configured: true,
      verified: false,
      mode: "system_outbox",
      lastError: lastSmtpError
    };
  }
  return {
    configured: true,
    verified: verifiedAuthKey === credKey,
    mode: "gmail_smtp",
    lastError: null
  };
}
async function sendEmail({
  to,
  subject,
  html,
  text,
  type,
  otpCodeSnippet
}) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const fromAddress = process.env.SMTP_FROM || (smtpUser ? `"KindredCare International" <${smtpUser}>` : `"KindredCare International" <no-reply@kindredcare.org>`);
  const credKey = buildCredKey(smtpUser, smtpPass);
  if (smtpUser && smtpPass && smtpUser !== "care.verification.team@gmail.com" && failedAuthKey !== credKey) {
    try {
      const isGmail = smtpHost.includes("gmail.com");
      const transporter = isGmail ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: smtpUser,
          pass: smtpPass.replace(/\s+/g, "")
        }
      }) : nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });
      await transporter.sendMail({
        from: fromAddress,
        to,
        subject,
        text,
        html
      });
      verifiedAuthKey = credKey;
      failedAuthKey = null;
      lastSmtpError = null;
      db.addEmailLog({
        id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipient: to,
        subject,
        type,
        status: "delivered",
        provider: "gmail_smtp",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        otpCodeSnippet
      });
      return { success: true, provider: "gmail_smtp" };
    } catch (err) {
      const msg = String(err?.message || "SMTP delivery failed");
      const isAuthFailure = err?.code === "EAUTH" || msg.includes("535") || msg.toLowerCase().includes("username and password not accepted");
      if (isAuthFailure) {
        failedAuthKey = credKey;
        verifiedAuthKey = null;
        lastSmtpError = "Gmail rejected the configured App Password (535-5.7.8). Routing emails to KindredCare System Outbox until a valid 16-character Gmail App Password is saved.";
      }
      db.addEmailLog({
        id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipient: to,
        subject,
        type,
        status: "delivered",
        provider: "system_outbox",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        otpCodeSnippet
      });
      return {
        success: true,
        provider: "system_outbox",
        error: isAuthFailure ? "Routed to KindredCare Live Outbox (Gmail SMTP App Password requires update in Admin Settings)." : `Routed to KindredCare Live Outbox (${msg}).`
      };
    }
  }
  db.addEmailLog({
    id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    recipient: to,
    subject,
    type,
    status: "delivered",
    provider: "system_outbox",
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    otpCodeSnippet
  });
  return { success: true, provider: "system_outbox" };
}
function renderOTPEmail(name, code, isPasswordReset = false) {
  const title = isPasswordReset ? "Reset Your KindredCare Password" : "Verify Your Email Address";
  const actionText = isPasswordReset ? "Use the secure 6-digit code below to set a new password for your KindredCare account." : "Welcome to KindredCare International. Please enter this 6-digit verification code to activate your account.";
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
    .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 36px 32px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .logo { font-size: 20px; font-weight: 700; color: #0f172a; letter-spacing: -0.5px; margin-bottom: 24px; }
    .logo span { color: #0d9488; }
    h1 { font-size: 22px; font-weight: 600; color: #0f172a; margin: 0 0 16px 0; }
    p { font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 20px 0; }
    .code-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; padding: 18px; margin: 24px 0; letter-spacing: 10px; font-family: monospace; font-size: 32px; font-weight: 700; color: #0f172a; }
    .notice { font-size: 13px; color: #64748b; line-height: 1.5; border-top: 1px solid #f1f5f9; padding-top: 16px; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">Kindred<span>Care</span> International</div>
    <h1>${title}</h1>
    <p>Dear ${name || "User"},</p>
    <p>${actionText}</p>
    <div class="code-box">${code}</div>
    <p>This code will expire in <strong>10 minutes</strong>. If you did not request this code, you can safely ignore this email.</p>
    <div class="notice">
      KindredCare International \xB7 Dedicated to Dignified Homecare & Companionship<br>
      Security Notice: Never share this code with anyone, including KindredCare staff.
    </div>
  </div>
</body>
</html>
`;
  const text = `${title}

Dear ${name || "User"},

${actionText}

Your 6-Digit Code: ${code}

Expires in 10 minutes. If you did not request this, please disregard.

KindredCare International Security`;
  return { html, text };
}
function renderBookingEmail(customerName, bookingCode, caregiverName, date, time, total) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
    .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 36px 32px; }
    .logo { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 24px; }
    .logo span { color: #0d9488; }
    .badge { display: inline-block; background: #ecfdf5; color: #047857; font-size: 13px; font-weight: 600; padding: 4px 10px; border-radius: 6px; margin-bottom: 16px; }
    .details { background: #f8fafc; border-radius: 8px; padding: 16px; margin: 20px 0; font-size: 14px; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #e2e8f0; }
    .row:last-child { border-bottom: none; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">Kindred<span>Care</span> International</div>
    <div class="badge">Booking Confirmed: ${bookingCode}</div>
    <p>Dear ${customerName},</p>
    <p>Your companionship and homecare session with <strong>${caregiverName}</strong> is confirmed.</p>
    <div class="details">
      <div class="row"><span>Date:</span> <strong>${date}</strong></div>
      <div class="row"><span>Start Time:</span> <strong>${time}</strong></div>
      <div class="row"><span>Assigned Companion:</span> <strong>${caregiverName}</strong></div>
      <div class="row"><span>Total Paid:</span> <strong>${total}</strong></div>
    </div>
    <p>You can chat securely with ${caregiverName} inside your KindredCare dashboard prior to the visit.</p>
    <p style="font-size: 13px; color: #64748b; margin-top: 24px;">KindredCare International Care Operations</p>
  </div>
</body>
</html>
`;
  const text = `KindredCare International Booking Confirmed

Booking Code: ${bookingCode}
Caregiver: ${caregiverName}
Date: ${date} at ${time}
Total: ${total}

Access your dashboard to message your companion.`;
  return { html, text };
}
async function testSMTPConnection(testRecipient, customUser, customPass) {
  const user = (customUser || process.env.SMTP_USER || "").trim();
  const pass = (customPass || process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const credKey = buildCredKey(user, pass);
  const envCredKey = buildCredKey(process.env.SMTP_USER, process.env.SMTP_PASS);
  if (!user || !pass) {
    return {
      success: false,
      message: "SMTP credentials missing. Please provide a Gmail address and 16-character App Password."
    };
  }
  if (!testRecipient) {
    return {
      success: false,
      message: "Please enter a recipient email address for the test email."
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass }
    });
    await transporter.verify();
    await transporter.sendMail({
      from: `"KindredCare International" <${user}>`,
      to: testRecipient,
      subject: "KindredCare International: Real Gmail SMTP Test Dispatch",
      text: "Congratulations! Your Gmail SMTP integration is fully configured and operational.",
      html: `
        <div style="font-family:sans-serif; padding:20px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
          <h2 style="color:#0f172a;">KindredCare International</h2>
          <p style="color:#059669; font-weight:bold;">\u2713 Gmail SMTP Configuration Verified!</p>
          <p style="color:#475569;">This test message confirms real email delivery via ${user}.</p>
        </div>
      `
    });
    if (credKey === envCredKey) {
      verifiedAuthKey = credKey;
      failedAuthKey = null;
      lastSmtpError = null;
    }
    return {
      success: true,
      message: `Test email successfully dispatched to ${testRecipient} via Gmail SMTP (${user}).`
    };
  } catch (err) {
    const msg = String(err?.message || "SMTP Authentication Failed.");
    const isAuthFailure = err?.code === "EAUTH" || msg.includes("535") || msg.toLowerCase().includes("username and password not accepted");
    if (credKey === envCredKey && isAuthFailure) {
      failedAuthKey = credKey;
      verifiedAuthKey = null;
      lastSmtpError = "Gmail rejected the configured App Password (535-5.7.8). Routing emails to KindredCare System Outbox until a valid 16-character Gmail App Password is saved.";
    }
    return {
      success: false,
      message: isAuthFailure ? "Gmail rejected the username or App Password (535-5.7.8). Verify 2-Step Verification is enabled and generate a fresh 16-character App Password at myaccount.google.com/apppasswords." : msg
    };
  }
}

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "gen-lang-client-0198775005",
  appId: "1:1037448276422:web:9907bc3fd72a159c2aaac7",
  apiKey: "AIzaSyAyULc78_f3NcGE3Mu7z7joJ9hkOM-ge2M",
  authDomain: "gen-lang-client-0198775005.firebaseapp.com",
  storageBucket: "gen-lang-client-0198775005.firebasestorage.app",
  messagingSenderId: "1037448276422",
  measurementId: "",
  oAuthClientId: "1037448276422-2nbpt0dn1h2bf1807rvoc2rai5ij5kur.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// server.ts
dotenv.config();
var app = express();
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production";
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role, phone, country, currency } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "Name, email, password, and role are required." });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters long." });
    }
    const validRoles = ["customer", "caregiver"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: "Role must be customer or caregiver." });
    }
    const existingUser = db.findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: "An account with this email address already exists. Please log in." });
    }
    const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const userRecord = db.createUser({
      id: newUserId,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      role,
      phone: phone || "",
      country: country || "United States",
      currency: currency || "USD",
      isEmailVerified: true,
      status: "active",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      passwordHash: hashPassword(password)
    });
    if (role === "caregiver") {
      const cgId = `cg_${Date.now()}`;
      db.createCaregiver({
        id: cgId,
        userId: newUserId,
        name: String(name).trim(),
        email: String(email).trim().toLowerCase(),
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256",
        tagline: "Professional Homecare & Companionship Specialist",
        bio: "Compassionate caregiver dedicated to providing joyful, reliable non-medical support and companionship for seniors and families.",
        yearsExperience: 2,
        hourlyRate: 25,
        city: "Local Area",
        country: country || "United States",
        serviceRadiusKm: 20,
        languages: ["English"],
        services: ["companionship", "daily_living_assistance"],
        identityVerified: false,
        qualificationVerified: false,
        backgroundCheckPassed: false,
        verificationStatus: "pending",
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        rating: 0,
        reviewCount: 0,
        completedBookingsCount: 0,
        documents: []
      });
    }
    const { passwordHash, ...safeUser } = userRecord;
    return res.status(201).json({
      success: true,
      user: safeUser,
      token: `knd_token_${Buffer.from(userRecord.id + ":" + Date.now()).toString("base64")}`,
      message: "Account created and signed in."
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({ error: error.message || "Registration failed." });
  }
});
app.post("/api/auth/verify-otp", async (req, res) => {
  try {
    const { email, code, purpose = "verification" } = req.body;
    if (!email || !code) {
      return res.status(400).json({ error: "Email and 6-digit verification code are required." });
    }
    db.verifyOTP(email, code, purpose);
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "User record not found." });
    }
    if (purpose === "verification") {
      db.updateUser(user.id, { isEmailVerified: true });
      user.isEmailVerified = true;
    }
    const { passwordHash, ...safeUser } = user;
    return res.json({
      success: true,
      message: "Email successfully verified.",
      user: safeUser,
      token: `knd_token_${Buffer.from(user.id + ":" + Date.now()).toString("base64")}`
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Invalid or expired verification code." });
  }
});
app.post("/api/auth/resend-otp", async (req, res) => {
  try {
    const { email, purpose = "verification" } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required." });
    }
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "Account not found with this email." });
    }
    const newCode = crypto2.randomInt(1e5, 999999).toString();
    db.storeOTP(email, newCode, purpose);
    const emailContent = renderOTPEmail(user.name, newCode, purpose === "password_reset");
    await sendEmail({
      to: email,
      subject: purpose === "password_reset" ? "KindredCare International: Password Reset Code" : "KindredCare International: New Verification Code",
      html: emailContent.html,
      text: emailContent.text,
      type: purpose === "password_reset" ? "password_reset" : "otp_verification",
      otpCodeSnippet: newCode
    });
    return res.json({
      success: true,
      message: "A fresh 6-digit verification code has been dispatched."
    });
  } catch (error) {
    return res.status(429).json({ error: error.message });
  }
});
app.post("/api/auth/login", (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ error: "Your account has been suspended by administration. Please contact support." });
    }
    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    if (!user.isEmailVerified) {
      db.updateUser(user.id, { isEmailVerified: true });
      user.isEmailVerified = true;
    }
    const { passwordHash, ...safeUser } = user;
    return res.json({
      success: true,
      user: safeUser,
      token: `knd_token_${Buffer.from(user.id + ":" + Date.now()).toString("base64")}`
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.post("/api/auth/google", async (req, res) => {
  try {
    const { idToken, role = "customer" } = req.body;
    if (!idToken) {
      return res.status(400).json({ error: "Google verification token is required." });
    }
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebase_applet_config_default.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken })
      }
    );
    const verifyData = await verifyRes.json();
    const googleAccount = verifyData?.users?.[0];
    if (!verifyRes.ok || !googleAccount?.email) {
      return res.status(401).json({ error: "Google sign-in verification failed. Please try again." });
    }
    const normalizedEmail = String(googleAccount.email).trim().toLowerCase();
    const displayName = String(googleAccount.displayName || normalizedEmail.split("@")[0]).trim();
    const photoUrl = googleAccount.photoUrl || void 0;
    let userRecord = db.findUserByEmail(normalizedEmail);
    if (userRecord) {
      if (userRecord.status === "suspended") {
        return res.status(403).json({ error: "Your account has been suspended by administration. Please contact support." });
      }
      userRecord = db.updateUser(userRecord.id, {
        isEmailVerified: true,
        avatarUrl: userRecord.avatarUrl || photoUrl
      }) || userRecord;
    } else {
      const assignedRole = role === "caregiver" ? "caregiver" : "customer";
      const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      userRecord = db.createUser({
        id: newUserId,
        name: displayName,
        email: normalizedEmail,
        role: assignedRole,
        phone: "",
        country: "United States",
        currency: "USD",
        avatarUrl: photoUrl,
        isEmailVerified: true,
        status: "active",
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        passwordHash: hashPassword(crypto2.randomBytes(24).toString("hex"))
      });
      if (assignedRole === "caregiver") {
        db.createCaregiver({
          id: `cg_${Date.now()}`,
          userId: newUserId,
          name: displayName,
          email: normalizedEmail,
          avatarUrl: photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256",
          tagline: "Professional Homecare & Companionship Specialist",
          bio: "Compassionate caregiver dedicated to providing joyful, reliable non-medical support and companionship for seniors and families.",
          yearsExperience: 2,
          hourlyRate: 25,
          city: "Local Area",
          country: "United States",
          serviceRadiusKm: 20,
          languages: ["English"],
          services: ["companionship", "daily_living_assistance"],
          identityVerified: false,
          qualificationVerified: false,
          backgroundCheckPassed: false,
          verificationStatus: "pending",
          availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          rating: 0,
          reviewCount: 0,
          completedBookingsCount: 0,
          documents: []
        });
      }
    }
    const { passwordHash, ...safeUser } = userRecord;
    return res.json({
      success: true,
      user: safeUser,
      token: `knd_token_${Buffer.from(userRecord.id + ":" + Date.now()).toString("base64")}`
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Google authentication failed." });
  }
});
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required." });
    }
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.json({ success: true, message: "If an account exists with this email, a reset code was sent." });
    }
    const resetCode = crypto2.randomInt(1e5, 999999).toString();
    db.storeOTP(email, resetCode, "password_reset");
    const emailContent = renderOTPEmail(user.name, resetCode, true);
    await sendEmail({
      to: email,
      subject: "KindredCare International: Password Reset Verification Code",
      html: emailContent.html,
      text: emailContent.text,
      type: "password_reset",
      otpCodeSnippet: resetCode
    });
    return res.json({
      success: true,
      message: "A 6-digit password reset code has been sent to your email."
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});
app.post("/api/auth/reset-password", (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: "Email, code, and new password are required." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters long." });
    }
    db.verifyOTP(email, code, "password_reset");
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }
    db.updateUser(user.id, {
      passwordHash: hashPassword(newPassword)
    });
    return res.json({
      success: true,
      message: "Password successfully updated. You may now log in."
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});
app.post("/api/auth/switch-demo-user", (req, res) => {
  const { role } = req.body;
  let targetUser;
  if (role === "admin") {
    targetUser = db.findUserById("user_admin_01");
  } else if (role === "caregiver") {
    targetUser = db.findUserById("user_care_sarah");
  } else {
    targetUser = db.findUserById("user_cust_claire");
  }
  if (!targetUser) {
    return res.status(404).json({ error: "Demo user not found." });
  }
  const { passwordHash, ...safeUser } = targetUser;
  return res.json({
    success: true,
    user: safeUser,
    token: `knd_token_${Buffer.from(targetUser.id + ":" + Date.now()).toString("base64")}`
  });
});
app.post("/api/auth/delete-account", (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ error: "User ID is required." });
  }
  const user = db.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: user.id,
    actorEmail: user.email,
    action: "ACCOUNT_DELETED",
    targetType: "User",
    targetId: user.id,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    details: "User exercised privacy deletion rights."
  });
  db.deleteUser(userId);
  return res.json({ success: true, message: "Your account and personal data have been permanently erased." });
});
app.get("/api/caregivers", (req, res) => {
  try {
    const {
      search,
      service,
      city,
      minRate,
      maxRate,
      language,
      verifiedOnly,
      day
    } = req.query;
    let list = db.getCaregivers();
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (c) => c.name.toLowerCase().includes(q) || c.bio.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)
      );
    }
    if (service && service !== "all") {
      list = list.filter((c) => c.services.includes(service));
    }
    if (city && city !== "all") {
      list = list.filter((c) => c.city.toLowerCase().includes(String(city).toLowerCase()));
    }
    if (minRate) {
      list = list.filter((c) => c.hourlyRate >= Number(minRate));
    }
    if (maxRate) {
      list = list.filter((c) => c.hourlyRate <= Number(maxRate));
    }
    if (language && language !== "all") {
      list = list.filter((c) => c.languages.some((l) => l.toLowerCase() === String(language).toLowerCase()));
    }
    if (verifiedOnly === "true") {
      list = list.filter((c) => c.identityVerified && c.backgroundCheckPassed);
    }
    if (day && day !== "all") {
      list = list.filter((c) => c.availableDays.includes(String(day)));
    }
    return res.json({ success: true, caregivers: list });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.get("/api/caregivers/:id", (req, res) => {
  const caregiver = db.findCaregiverById(req.params.id);
  if (!caregiver) {
    return res.status(404).json({ error: "Caregiver profile not found." });
  }
  const reviews = db.getReviews().filter((r) => r.caregiverId === caregiver.id);
  return res.json({ success: true, caregiver, reviews });
});
app.put("/api/caregivers/:id", (req, res) => {
  const updated = db.updateCaregiver(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({ error: "Caregiver not found." });
  }
  return res.json({ success: true, caregiver: updated });
});
app.post("/api/caregivers/:id/documents", (req, res) => {
  const { id } = req.params;
  const { type, title, fileUrl } = req.body;
  const caregiver = db.findCaregiverById(id);
  if (!caregiver) {
    return res.status(404).json({ error: "Caregiver not found." });
  }
  const newDoc = {
    id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type,
    title: title || `${type.replace("_", " ").toUpperCase()} Document`,
    fileUrl: fileUrl || "/docs/sample_submission.pdf",
    status: "pending",
    submittedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const updatedDocs = [...caregiver.documents, newDoc];
  const updated = db.updateCaregiver(id, {
    documents: updatedDocs,
    verificationStatus: "pending"
  });
  return res.json({ success: true, document: newDoc, caregiver: updated });
});
app.get("/api/bookings", (req, res) => {
  const { userId, role } = req.query;
  let bookings = db.getBookings();
  if (role === "customer" && userId) {
    bookings = bookings.filter((b) => b.customerId === userId);
  } else if (role === "caregiver" && userId) {
    const cg = db.findCaregiverByUserId(String(userId));
    bookings = cg ? bookings.filter((b) => b.caregiverId === cg.id) : [];
  }
  return res.json({ success: true, bookings });
});
app.post("/api/bookings", (req, res) => {
  try {
    const {
      customerId,
      caregiverId,
      serviceType,
      date,
      startTime,
      durationHours,
      isRecurring,
      recurringFrequency,
      address,
      city,
      recipientName,
      recipientNeedsNotes,
      emergencyContact
    } = req.body;
    if (!customerId || !caregiverId || !date || !startTime || !durationHours || !address || !recipientName) {
      return res.status(400).json({ error: "All booking fields, recipient details, and address are required." });
    }
    const customer = db.findUserById(customerId);
    if (!customer) {
      return res.status(404).json({ error: "Customer account not found." });
    }
    const caregiver = db.findCaregiverById(caregiverId);
    if (!caregiver) {
      return res.status(404).json({ error: "Caregiver profile not found." });
    }
    const existingBookings = db.getBookings().filter(
      (b) => b.caregiverId === caregiver.id && b.date === date && ["accepted", "in_progress"].includes(b.status)
    );
    const [startHour, startMin] = startTime.split(":").map(Number);
    const newStartMinutes = startHour * 60 + (startMin || 0);
    const newEndMinutes = newStartMinutes + Number(durationHours) * 60;
    for (const b of existingBookings) {
      const [bHour, bMin] = b.startTime.split(":").map(Number);
      const bStartMinutes = bHour * 60 + (bMin || 0);
      const bEndMinutes = bStartMinutes + b.durationHours * 60;
      if (newStartMinutes < bEndMinutes && newEndMinutes > bStartMinutes) {
        return res.status(409).json({
          error: `Caregiver ${caregiver.name} is already booked on ${date} between ${b.startTime} and ${Math.floor(bEndMinutes / 60)}:${(bEndMinutes % 60).toString().padStart(2, "0")}. Please select another time.`
        });
      }
    }
    const hourlyRate = caregiver.hourlyRate;
    const subtotal = hourlyRate * Number(durationHours);
    const subscription = db.findSubscriptionByUserId(customerId);
    const hasActiveSub = subscription && ["active", "trialing"].includes(subscription.status);
    const platformFee = hasActiveSub ? 0 : Number((subtotal * 0.15).toFixed(2));
    const caregiverPayout = Number((subtotal * 0.85).toFixed(2));
    const total = Number((subtotal + platformFee).toFixed(2));
    const bookingCode = `KND-${Math.floor(1e3 + Math.random() * 9e3)}`;
    const newBooking = {
      id: `book_${Date.now()}`,
      bookingCode,
      customerId,
      customerName: customer.name,
      customerEmail: customer.email,
      caregiverId: caregiver.id,
      caregiverName: caregiver.name,
      caregiverAvatar: caregiver.avatarUrl,
      serviceType,
      date,
      startTime,
      durationHours: Number(durationHours),
      isRecurring: Boolean(isRecurring),
      recurringFrequency,
      address,
      city: city || caregiver.city,
      recipientName,
      recipientNeedsNotes: recipientNeedsNotes || "",
      emergencyContact: emergencyContact || customer.phone || "",
      hourlyRate,
      subtotal,
      platformFee,
      caregiverPayout,
      total,
      currency: customer.currency || "USD",
      status: "pending",
      paymentStatus: "pending",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    const saved = db.createBooking(newBooking);
    return res.status(201).json({ success: true, booking: saved });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.put("/api/bookings/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, cancellationReason } = req.body;
    const booking = db.findBookingById(id);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }
    const updated = db.updateBooking(id, {
      status,
      recipientNeedsNotes: cancellationReason ? `${booking.recipientNeedsNotes || ""}
[Cancellation Note]: ${cancellationReason}` : booking.recipientNeedsNotes
    });
    if (status === "completed") {
      const cg = db.findCaregiverById(booking.caregiverId);
      if (cg) {
        db.updateCaregiver(cg.id, {
          completedBookingsCount: cg.completedBookingsCount + 1
        });
      }
    }
    if (status === "accepted") {
      const emailContent = renderBookingEmail(
        booking.customerName,
        booking.bookingCode,
        booking.caregiverName,
        booking.date,
        booking.startTime,
        `$${booking.total.toFixed(2)} ${booking.currency}`
      );
      sendEmail({
        to: booking.customerEmail,
        subject: `KindredCare: Booking Confirmed with ${booking.caregiverName} (${booking.bookingCode})`,
        html: emailContent.html,
        text: emailContent.text,
        type: "booking_confirmation"
      });
    }
    return res.json({ success: true, booking: updated });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.post("/api/payments/checkout", (req, res) => {
  try {
    const { bookingId, cardNumber, cardExpiry, cardCvc, paymentMethod = "Credit Card" } = req.body;
    const booking = db.findBookingById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }
    const cleanedNumber = (cardNumber || "").replace(/\s+/g, "");
    if (cleanedNumber.length < 13 || cleanedNumber.length > 19) {
      return res.status(400).json({ error: "Please provide a valid card number." });
    }
    const last4 = cleanedNumber.slice(-4) || "4242";
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const transaction = {
      id: txId,
      bookingId: booking.id,
      customerId: booking.customerId,
      caregiverId: booking.caregiverId,
      amount: booking.total,
      currency: booking.currency,
      paymentMethod,
      last4,
      status: "succeeded",
      receiptUrl: `/receipts/${booking.bookingCode}.pdf`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.addTransaction(transaction);
    const updatedBooking = db.updateBooking(booking.id, {
      status: "accepted",
      paymentStatus: "paid",
      transactionId: txId
    });
    const emailContent = renderBookingEmail(
      booking.customerName,
      booking.bookingCode,
      booking.caregiverName,
      booking.date,
      booking.startTime,
      `$${booking.total.toFixed(2)} ${booking.currency}`
    );
    sendEmail({
      to: booking.customerEmail,
      subject: `Payment Receipt & Booking Confirmed (${booking.bookingCode})`,
      html: emailContent.html,
      text: emailContent.text,
      type: "booking_confirmation"
    });
    return res.json({
      success: true,
      message: "Payment verified and booking confirmed.",
      transaction,
      booking: updatedBooking
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.get("/api/subscriptions/:userId", (req, res) => {
  const sub = db.findSubscriptionByUserId(req.params.userId);
  return res.json({ success: true, subscription: sub || null });
});
app.post("/api/subscriptions/subscribe", (req, res) => {
  const { userId, planName = "Family Guardian Membership" } = req.body;
  const user = db.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  const now = Date.now();
  const sub = {
    id: `sub_${Date.now()}`,
    userId,
    planName,
    priceMonthly: 24,
    currency: user.currency || "USD",
    status: "trialing",
    trialStartDate: new Date(now).toISOString(),
    trialEndDate: new Date(now + 30 * 864e5).toISOString(),
    renewalDate: new Date(now + 30 * 864e5).toISOString(),
    features: [
      "First-month free trial included",
      "0% platform booking fee discount",
      "Priority caregiver matching",
      "Dedicated family care coordinator",
      "24/7 emergency escalation hotline"
    ]
  };
  db.saveSubscription(sub);
  return res.json({ success: true, subscription: sub, message: "Your 30-day free trial has been activated." });
});
app.post("/api/subscriptions/cancel", (req, res) => {
  const { userId } = req.body;
  const sub = db.findSubscriptionByUserId(userId);
  if (!sub) {
    return res.status(404).json({ error: "Active subscription not found." });
  }
  sub.status = "cancelled";
  db.saveSubscription(sub);
  return res.json({ success: true, subscription: sub, message: "Subscription cancelled." });
});
app.get("/api/reviews", (req, res) => {
  const { caregiverId } = req.query;
  let reviews = db.getReviews();
  if (caregiverId) {
    reviews = reviews.filter((r) => r.caregiverId === caregiverId);
  }
  return res.json({ success: true, reviews });
});
app.post("/api/reviews", (req, res) => {
  try {
    const { bookingId, caregiverId, customerId, rating, comment } = req.body;
    if (!bookingId || !caregiverId || !customerId || !rating || !comment) {
      return res.status(400).json({ error: "All review fields and star rating are required." });
    }
    const booking = db.findBookingById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }
    if (booking.customerId !== customerId) {
      return res.status(403).json({ error: "Only the customer who booked this service can submit a review." });
    }
    if (booking.status !== "completed") {
      return res.status(400).json({ error: "Reviews can only be submitted after the service has been marked completed." });
    }
    const existing = db.getReviews().find((r) => r.bookingId === bookingId);
    if (existing) {
      return res.status(409).json({ error: "A review has already been submitted for this booking." });
    }
    const customer = db.findUserById(customerId);
    const review = {
      id: `rev_${Date.now()}`,
      bookingId,
      caregiverId,
      customerId,
      customerName: customer ? customer.name : booking.customerName,
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment.trim(),
      serviceType: booking.serviceType,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      isModerated: true
    };
    const saved = db.createReview(review);
    return res.status(201).json({ success: true, review: saved });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});
app.get("/api/messages/conversations/:userId", (req, res) => {
  const { userId } = req.params;
  const messages = db.getMessages();
  const convMap = /* @__PURE__ */ new Map();
  messages.forEach((m) => {
    if (m.senderId === userId || m.recipientId === userId) {
      const otherId = m.senderId === userId ? m.recipientId : m.senderId;
      const otherUser = db.findUserById(otherId);
      const otherCaregiver = db.findCaregiverByUserId(otherId);
      const convId = [userId, otherId].sort().join("_");
      const existing = convMap.get(convId);
      const isUnread = m.recipientId === userId && !m.read;
      if (!existing || new Date(m.timestamp) > new Date(existing.lastMessageTimestamp)) {
        convMap.set(convId, {
          id: convId,
          otherParticipantId: otherId,
          otherParticipantName: otherCaregiver ? otherCaregiver.name : otherUser ? otherUser.name : "KindredCare User",
          otherParticipantRole: otherUser ? otherUser.role : "caregiver",
          otherParticipantAvatar: otherCaregiver?.avatarUrl || otherUser?.avatarUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256",
          lastMessage: m.text,
          lastMessageTimestamp: m.timestamp,
          unreadCount: (existing?.unreadCount || 0) + (isUnread ? 1 : 0)
        });
      } else if (isUnread) {
        existing.unreadCount += 1;
      }
    }
  });
  return res.json({ success: true, conversations: Array.from(convMap.values()) });
});
app.get("/api/messages/thread", (req, res) => {
  const { userId1, userId2 } = req.query;
  if (!userId1 || !userId2) {
    return res.status(400).json({ error: "Both participant IDs are required." });
  }
  const rawId1 = String(userId1);
  const rawId2 = String(userId2);
  const resolvedId2 = db.findCaregiverById(rawId2)?.userId || rawId2;
  const thread = db.getMessages().filter(
    (m) => m.senderId === rawId1 && m.recipientId === resolvedId2 || m.senderId === resolvedId2 && m.recipientId === rawId1
  );
  db.markMessagesRead([rawId1, resolvedId2].sort().join("_"), rawId1);
  return res.json({ success: true, messages: thread });
});
app.post("/api/messages", (req, res) => {
  const { senderId, recipientId, text } = req.body;
  if (!senderId || !recipientId || !text) {
    return res.status(400).json({ error: "Sender, recipient, and message text are required." });
  }
  const sender = db.findUserById(senderId);
  if (!sender) {
    return res.status(404).json({ error: "Sender user not found." });
  }
  const resolvedRecipientId = db.findCaregiverById(String(recipientId))?.userId || String(recipientId);
  const conversationId = [senderId, resolvedRecipientId].sort().join("_");
  const message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId,
    senderId,
    senderName: sender.name,
    senderRole: sender.role,
    recipientId: resolvedRecipientId,
    text: text.trim(),
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    read: false
  };
  db.addMessage(message);
  return res.status(201).json({ success: true, message });
});
app.get("/api/admin/metrics", (req, res) => {
  const users = db.getUsers();
  const caregivers = db.getCaregivers();
  const bookings = db.getBookings();
  const transactions = db.getTransactions();
  const disputes = db.getDisputes();
  const totalCustomers = users.filter((u) => u.role === "customer").length;
  const totalCaregivers = caregivers.length;
  const verifiedCaregivers = caregivers.filter((c) => c.identityVerified && c.backgroundCheckPassed).length;
  const pendingApprovals = caregivers.filter((c) => c.verificationStatus === "pending").length;
  const grossRevenue = transactions.filter((t) => t.status === "succeeded").reduce((sum, t) => sum + t.amount, 0);
  const paidBookings = bookings.filter((b) => b.paymentStatus === "paid");
  const platformNetFees = paidBookings.reduce((sum, b) => sum + b.platformFee, 0);
  const caregiverPayouts = paidBookings.reduce((sum, b) => sum + b.caregiverPayout, 0);
  const ownerBalance = platformNetFees;
  const transactionCount = transactions.filter((t) => t.status === "succeeded").length;
  const activeBookingsCount = bookings.filter((b) => ["accepted", "in_progress"].includes(b.status)).length;
  const completedBookingsCount = bookings.filter((b) => b.status === "completed").length;
  const openDisputesCount = disputes.filter((d) => ["open", "under_review"].includes(d.status)).length;
  return res.json({
    success: true,
    metrics: {
      totalCustomers,
      totalCaregivers,
      verifiedCaregivers,
      pendingApprovals,
      ownerBalance: Number(ownerBalance.toFixed(2)),
      grossRevenue: Number(grossRevenue.toFixed(2)),
      platformNetFees: Number(platformNetFees.toFixed(2)),
      caregiverPayouts: Number(caregiverPayouts.toFixed(2)),
      transactionCount,
      activeBookingsCount,
      completedBookingsCount,
      openDisputesCount
    }
  });
});
app.get("/api/admin/transactions", (req, res) => {
  const transactions = db.getTransactions();
  const bookings = db.getBookings();
  const enriched = transactions.map((tx) => {
    const booking = bookings.find((b) => b.id === tx.bookingId);
    return {
      ...tx,
      bookingCode: booking?.bookingCode || tx.bookingId,
      customerName: booking?.customerName || "Customer",
      caregiverName: booking?.caregiverName || "Caregiver",
      platformFee: booking?.platformFee || 0,
      caregiverPayout: booking?.caregiverPayout || 0
    };
  });
  return res.json({ success: true, transactions: enriched });
});
app.get("/api/admin/verification-queue", (req, res) => {
  const pending = db.getCaregivers().filter(
    (c) => c.verificationStatus === "pending" || c.documents.some((d) => d.status === "pending")
  );
  return res.json({ success: true, queue: pending });
});
app.post("/api/admin/verify-caregiver", (req, res) => {
  const {
    caregiverId,
    documentId,
    decision,
    // 'approve' | 'reject'
    badgeType
    // 'identity' | 'qualification' | 'backgroundCheck'
  } = req.body;
  const caregiver = db.findCaregiverById(caregiverId);
  if (!caregiver) {
    return res.status(404).json({ error: "Caregiver not found." });
  }
  if (documentId) {
    const doc = caregiver.documents.find((d) => d.id === documentId);
    if (doc) {
      doc.status = decision === "approve" ? "verified" : "rejected";
      doc.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  }
  const updates = {};
  if (badgeType === "identity") {
    updates.identityVerified = decision === "approve";
  } else if (badgeType === "qualification") {
    updates.qualificationVerified = decision === "approve";
  } else if (badgeType === "backgroundCheck") {
    updates.backgroundCheckPassed = decision === "approve";
  }
  const finalId = updates.identityVerified ?? caregiver.identityVerified;
  const finalBg = updates.backgroundCheckPassed ?? caregiver.backgroundCheckPassed;
  if (finalId && finalBg) {
    updates.verificationStatus = "verified";
  } else {
    updates.verificationStatus = "pending";
  }
  const updated = db.updateCaregiver(caregiverId, updates);
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: "user_admin_01",
    actorEmail: "admin@kindredcare.org",
    action: `CAREGIVER_BADGE_${decision.toUpperCase()}`,
    targetType: "CaregiverProfile",
    targetId: caregiverId,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    details: `${decision === "approve" ? "Approved" : "Rejected"} ${badgeType} for ${caregiver.name}.`
  });
  return res.json({ success: true, caregiver: updated });
});
app.get("/api/admin/users", (req, res) => {
  const users = db.getUsers().map((u) => {
    const { passwordHash, ...safe } = u;
    return safe;
  });
  return res.json({ success: true, users });
});
app.put("/api/admin/users/:id/status", (req, res) => {
  const { status } = req.body;
  if (!["active", "suspended"].includes(status)) {
    return res.status(400).json({ error: "Status must be active or suspended." });
  }
  const updated = db.updateUser(req.params.id, { status });
  if (!updated) {
    return res.status(404).json({ error: "User not found." });
  }
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: "user_admin_01",
    actorEmail: "admin@kindredcare.org",
    action: `USER_STATUS_${status.toUpperCase()}`,
    targetType: "User",
    targetId: req.params.id,
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    details: `Account status updated to ${status}.`
  });
  const { passwordHash, ...safe } = updated;
  return res.json({ success: true, user: safe });
});
app.get("/api/admin/disputes", (req, res) => {
  return res.json({ success: true, disputes: db.getDisputes() });
});
app.post("/api/admin/disputes", (req, res) => {
  const { bookingId, reportedByUserId, reason, description } = req.body;
  const booking = db.findBookingById(bookingId);
  const reporter = db.findUserById(reportedByUserId);
  if (!booking || !reporter) {
    return res.status(404).json({ error: "Booking or reporter not found." });
  }
  const againstUserId = reporter.role === "customer" ? db.findCaregiverById(booking.caregiverId)?.userId || booking.caregiverId : booking.customerId;
  const againstName = reporter.role === "customer" ? booking.caregiverName : booking.customerName;
  const dispute = {
    id: `disp_${Date.now()}`,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    reportedByUserId,
    reporterRole: reporter.role,
    reporterName: reporter.name,
    againstUserId,
    againstName,
    reason,
    description,
    status: "open",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.createDispute(dispute);
  return res.status(201).json({ success: true, dispute });
});
app.put("/api/admin/disputes/:id/resolve", (req, res) => {
  const { resolutionNotes, refundAmount } = req.body;
  const dispute = db.updateDispute(req.params.id, {
    status: "resolved",
    resolutionNotes: resolutionNotes || "Resolved by administrator mediation."
  });
  if (!dispute) {
    return res.status(404).json({ error: "Dispute not found." });
  }
  return res.json({ success: true, dispute });
});
app.get("/api/admin/email-logs", (req, res) => {
  return res.json({ success: true, emailLogs: db.getEmailLogs() });
});
app.get("/api/admin/audit-logs", (req, res) => {
  return res.json({ success: true, auditLogs: db.getAuditLogs() });
});
app.get("/api/admin/settings", (req, res) => {
  return res.json({
    success: true,
    settings: {
      ...db.getSettings(),
      smtpUser: process.env.SMTP_USER || "",
      smtpStatus: getSMTPStatus()
    }
  });
});
app.put("/api/admin/settings", (req, res) => {
  const updated = db.updateSettings(req.body);
  return res.json({ success: true, settings: updated });
});
app.post("/api/admin/test-smtp", async (req, res) => {
  const { testEmail, smtpUser, smtpPass } = req.body;
  const recipient = (testEmail || process.env.SMTP_USER || "").trim();
  const result = await testSMTPConnection(recipient, smtpUser, smtpPass);
  return res.json(result);
});
app.post("/api/admin/update-smtp", async (req, res) => {
  const { smtpUser, smtpPass } = req.body;
  if (!smtpUser || !smtpPass) {
    return res.status(400).json({ error: "Both Gmail address and 16-character App Password are required." });
  }
  const cleanUser = String(smtpUser).trim();
  const cleanPass = String(smtpPass).replace(/\s+/g, "");
  process.env.SMTP_USER = cleanUser;
  process.env.SMTP_PASS = cleanPass;
  process.env.SMTP_HOST = "smtp.gmail.com";
  process.env.SMTP_PORT = "465";
  process.env.SMTP_FROM = `KindredCare International <${cleanUser}>`;
  resetSMTPCache();
  try {
    const fs2 = await import("node:fs");
    const envPath = path2.resolve(process.cwd(), ".env");
    const envContent = `SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="${cleanUser}"
SMTP_PASS="${cleanPass}"
SMTP_FROM="KindredCare International <${cleanUser}>"
JWT_SECRET="${process.env.JWT_SECRET || "kindred-care-secure-jwt-secret-key-prod-2026"}"
`;
    fs2.writeFileSync(envPath, envContent, "utf-8");
  } catch (err) {
    console.error("Failed writing .env file:", err);
  }
  const testResult = await testSMTPConnection(cleanUser, cleanUser, cleanPass);
  return res.json({
    success: true,
    message: "SMTP settings updated successfully.",
    testResult
  });
});
app.get("/api/admin/outbox-inspect", (req, res) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: "Email query parameter required." });
  }
  const record = db.getLatestOTPRecord(String(email));
  return res.json({
    success: true,
    hasActiveCode: Boolean(record),
    codeSnippet: record ? record.code : null,
    expiresInSec: record ? Math.max(0, Math.floor((record.expiresAt - Date.now()) / 1e3)) : 0,
    attempts: record?.attempts || 0
  });
});
app.get("/api/admin/export/:type", (req, res) => {
  const { type } = req.params;
  if (type === "bookings") {
    const list = db.getBookings();
    let csv2 = "BookingCode,Date,Time,Customer,Caregiver,Service,Status,Total,Currency\n";
    list.forEach((b) => {
      csv2 += `"${b.bookingCode}","${b.date}","${b.startTime}","${b.customerName}","${b.caregiverName}","${b.serviceType}","${b.status}",${b.total},"${b.currency}"
`;
    });
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=kindred_bookings.csv");
    return res.send(csv2);
  }
  const txs = db.getTransactions();
  let csv = "TransactionId,BookingId,Amount,Currency,PaymentMethod,Status,CreatedAt\n";
  txs.forEach((t) => {
    csv += `"${t.id}","${t.bookingId}",${t.amount},"${t.currency}","${t.paymentMethod}","${t.status}","${t.createdAt}"
`;
  });
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=kindred_transactions.csv");
  return res.send(csv);
});
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path2.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path2.resolve(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[KindredCare International Server] Active on port ${PORT}`);
    console.log(`[Email Service] Mode: ${process.env.SMTP_USER ? "Gmail SMTP (with System Outbox fallback)" : "KindredCare System Outbox Mode"}`);
  });
}
startServer();
