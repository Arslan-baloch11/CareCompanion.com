import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { 
  User, 
  CaregiverProfile, 
  Booking, 
  Review, 
  Message, 
  Conversation, 
  Transaction, 
  Subscription, 
  EmailLog, 
  AuditLog, 
  Dispute, 
  SystemSettings 
} from '../types/index.ts';

// Secure password hashing with Node crypto scrypt
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const [salt, key] = combinedHash.split(':');
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  } catch {
    return false;
  }
}

export interface OTPRecord {
  email: string;
  code: string;
  purpose: 'verification' | 'password_reset';
  expiresAt: number; // unix timestamp ms
  attempts: number;
  lastSentAt: number;
}

interface DatabaseSchema {
  users: (User & { passwordHash: string })[];
  caregivers: CaregiverProfile[];
  bookings: Booking[];
  reviews: Review[];
  messages: Message[];
  transactions: Transaction[];
  subscriptions: Subscription[];
  emailLogs: EmailLog[];
  auditLogs: AuditLog[];
  disputes: Dispute[];
  otps: Record<string, OTPRecord>;
  settings: SystemSettings;
}

const DB_FILE_PATH = (process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME)
  ? path.join('/tmp', 'local-data-store.json')
  : path.resolve(process.cwd(), 'local-data-store.json');

const INITIAL_SETTINGS: SystemSettings = {
  defaultCurrency: 'USD',
  platformFeePercent: 15,
  freeTrialDays: 30,
  supportedCurrencies: [
    { code: 'USD', symbol: '$', rateAgainstUSD: 1.0, name: 'US Dollar' },
    { code: 'GBP', symbol: '£', rateAgainstUSD: 0.78, name: 'British Pound' },
    { code: 'EUR', symbol: '€', rateAgainstUSD: 0.92, name: 'Euro' },
    { code: 'CAD', symbol: 'C$', rateAgainstUSD: 1.36, name: 'Canadian Dollar' },
    { code: 'AUD', symbol: 'A$', rateAgainstUSD: 1.52, name: 'Australian Dollar' },
    { code: 'SGD', symbol: 'S$', rateAgainstUSD: 1.34, name: 'Singapore Dollar' }
  ],
  smtpConfigured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS)
};

export const OWNER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'arslanahmadani104@gmail.com').trim().toLowerCase();

function getInitialAdminPasswordHash(): string {
  return hashPassword(process.env.ADMIN_PASSWORD || 'ArslanOwner#2026');
}

const SEED_USERS: (User & { passwordHash: string })[] = [
  {
    id: 'user_admin_01',
    name: 'Arslan Ahmad (Owner)',
    email: OWNER_ADMIN_EMAIL,
    role: 'admin',
    phone: '+1 (555) 019-2831',
    country: 'United States',
    currency: 'USD',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 60 * 86400000).toISOString(),
    passwordHash: getInitialAdminPasswordHash()
  },
  {
    id: 'user_cust_claire',
    name: 'Claire Kensington',
    email: 'claire.family@kindredcare.org',
    role: 'customer',
    phone: '+1 (555) 438-9921',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_elena_avatar_1792563356911.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
    passwordHash: hashPassword('FamilyCare2026!')
  },
  {
    id: 'user_care_sarah',
    name: 'Sarah Mitchell, RN',
    email: 'sarah.mitchell@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (555) 782-1144',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_sarah_avatar_1792563356382.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 45 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_david',
    name: 'David Morrison',
    email: 'david.morrison@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (555) 332-9011',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_david_avatar_1792563356698.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 35 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_elena',
    name: 'Elena Vance',
    email: 'elena.vance@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (555) 890-3412',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_elena_avatar_1792563356911.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_amara',
    name: 'Amara Okafor, RN',
    email: 'amara.okafor@kindredcare.org',
    role: 'caregiver',
    phone: '+44 20 7946 0821',
    country: 'United Kingdom',
    currency: 'GBP',
    avatarUrl: '/images/caregiver_amara_avatar_1796058207767.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_daniel',
    name: 'Daniel Alvarez, CNA',
    email: 'daniel.alvarez@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (512) 555-0148',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_daniel_avatar_1796058209387.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 22 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_priya',
    name: 'Priya Nair',
    email: 'priya.nair@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (416) 555-0194',
    country: 'Canada',
    currency: 'CAD',
    avatarUrl: '/images/caregiver_priya_avatar_1796058208522.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 28 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_hana',
    name: 'Hana Sato',
    email: 'hana.sato@kindredcare.org',
    role: 'caregiver',
    phone: '+65 6789 4120',
    country: 'Singapore',
    currency: 'SGD',
    avatarUrl: '/images/caregiver_hana_avatar_1796058210258.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 18 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  },
  {
    id: 'user_care_applicant_marcus',
    name: 'Marcus Chen',
    email: 'marcus.chen@kindredcare.org',
    role: 'caregiver',
    phone: '+1 (555) 671-4409',
    country: 'United States',
    currency: 'USD',
    avatarUrl: '/images/caregiver_marcus_avatar_1796058210374.jpg',
    isEmailVerified: true,
    status: 'active',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    passwordHash: hashPassword('CareGiver2026!')
  }
];

const SEED_CAREGIVERS: CaregiverProfile[] = [
  {
    id: 'cg_sarah',
    userId: 'user_care_sarah',
    name: 'Sarah Mitchell, RN',
    email: 'sarah.mitchell@kindredcare.org',
    avatarUrl: '/images/caregiver_sarah_avatar_1792563356382.jpg',
    tagline: 'Certified Geriatric Nurse & Dedicated Senior Companion',
    bio: 'With over 8 years in elderly care and post-operative recovery, I specialize in providing dignified, joyful non-medical companionship, medication reminders, meal preparation, and cognitive stimulation for seniors living independently.',
    yearsExperience: 8,
    hourlyRate: 32,
    city: 'Seattle, WA',
    country: 'United States',
    serviceRadiusKm: 25,
    languages: ['English', 'Spanish'],
    services: [
      'companionship',
      'senior_care',
      'daily_living_assistance',
      'medication_reminders',
      'meal_preparation',
      'respite_care'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 4.95,
    reviewCount: 38,
    completedBookingsCount: 84,
    documents: [
      {
        id: 'doc_sarah_id',
        type: 'government_id',
        title: 'US Passport Verification',
        fileUrl: '/docs/samples/sarah_passport.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 44 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 86400000).toISOString(),
        notes: 'Identity confirmed against federal registry.'
      },
      {
        id: 'doc_sarah_nurs',
        type: 'nursing_certification',
        title: 'Washington State RN License #RN604812',
        fileUrl: '/docs/samples/sarah_rn_license.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 44 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 86400000).toISOString(),
        notes: 'Active good standing verified with Department of Health.'
      },
      {
        id: 'doc_sarah_bg',
        type: 'police_check',
        title: 'FBI / State Background Check Certificate',
        fileUrl: '/docs/samples/sarah_police_check.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 44 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 43 * 86400000).toISOString(),
        notes: 'Clean record. Zero infractions.'
      }
    ]
  },
  {
    id: 'cg_david',
    userId: 'user_care_david',
    name: 'David Morrison',
    email: 'david.morrison@kindredcare.org',
    avatarUrl: '/images/caregiver_david_avatar_1792563356698.jpg',
    tagline: 'Compassionate Elder Companion & Dementia Support Partner',
    bio: 'Patient and attentive companion focused on daily walks, stimulating conversations, arts, transport to medical appointments, and gentle assistance. Certified in Alzheimer and memory care non-medical engagement.',
    yearsExperience: 6,
    hourlyRate: 28,
    city: 'Bellevue, WA',
    country: 'United States',
    serviceRadiusKm: 30,
    languages: ['English'],
    services: [
      'companionship',
      'errands_transport',
      'dementia_support',
      'daily_living_assistance',
      'light_housekeeping'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Tuesday', 'Wednesday', 'Thursday', 'Saturday', 'Sunday'],
    rating: 4.88,
    reviewCount: 26,
    completedBookingsCount: 52,
    documents: [
      {
        id: 'doc_david_id',
        type: 'government_id',
        title: 'State Real-ID Driver License',
        fileUrl: '/docs/samples/david_id.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 34 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 86400000).toISOString()
      },
      {
        id: 'doc_david_cpr',
        type: 'cpr_first_aid',
        title: 'American Heart Association CPR / BLS',
        fileUrl: '/docs/samples/david_cpr.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 34 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 86400000).toISOString()
      },
      {
        id: 'doc_david_bg',
        type: 'police_check',
        title: 'Comprehensive National Background Check',
        fileUrl: '/docs/samples/david_bg.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 34 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 33 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_elena',
    userId: 'user_care_elena',
    name: 'Elena Vance',
    email: 'elena.vance@kindredcare.org',
    avatarUrl: '/images/caregiver_elena_avatar_1792563356911.jpg',
    tagline: 'Experienced Family Caregiver & Nutrition Specialist',
    bio: 'Dedicated homecare companion with a passion for wholesome home-cooked meals, physical mobility support, reading companionship, and social interaction for seniors maintaining active lives at home.',
    yearsExperience: 10,
    hourlyRate: 35,
    city: 'Redmond, WA',
    country: 'United States',
    serviceRadiusKm: 20,
    languages: ['English', 'French', 'Italian'],
    services: [
      'companionship',
      'senior_care',
      'meal_preparation',
      'daily_living_assistance',
      'light_housekeeping',
      'respite_care'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Monday', 'Wednesday', 'Friday', 'Saturday'],
    rating: 5.0,
    reviewCount: 42,
    completedBookingsCount: 96,
    documents: [
      {
        id: 'doc_elena_id',
        type: 'government_id',
        title: 'US Passport Verification',
        fileUrl: '/docs/samples/elena_passport.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 24 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 23 * 86400000).toISOString()
      },
      {
        id: 'doc_elena_bg',
        type: 'police_check',
        title: 'State Patrol Criminal History Clearance',
        fileUrl: '/docs/samples/elena_bg.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 24 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 23 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_amara',
    userId: 'user_care_amara',
    name: 'Amara Okafor, RN',
    email: 'amara.okafor@kindredcare.org',
    avatarUrl: '/images/caregiver_amara_avatar_1796058207767.jpg',
    tagline: 'Registered Nurse & Post-Recovery Senior Companion',
    bio: 'Over 11 years supporting older adults after hospital discharge in Greater London. Warm, observant companion offering medication schedule reminders, gentle mobility support, nourishing meal prep, and heartfelt conversation.',
    yearsExperience: 11,
    hourlyRate: 34,
    city: 'London, UK',
    country: 'United Kingdom',
    serviceRadiusKm: 25,
    languages: ['English', 'French'],
    services: [
      'companionship',
      'senior_care',
      'medication_reminders',
      'daily_living_assistance',
      'dementia_support',
      'respite_care'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Monday', 'Tuesday', 'Thursday', 'Friday', 'Saturday'],
    rating: 4.96,
    reviewCount: 31,
    completedBookingsCount: 68,
    documents: [
      {
        id: 'doc_amara_id',
        type: 'government_id',
        title: 'UK Passport Verification',
        fileUrl: '/docs/samples/amara_passport.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 29 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 28 * 86400000).toISOString()
      },
      {
        id: 'doc_amara_nmc',
        type: 'nursing_certification',
        title: 'NMC Registered Nurse Pin #14C8921E',
        fileUrl: '/docs/samples/amara_nmc.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 29 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 28 * 86400000).toISOString()
      },
      {
        id: 'doc_amara_dbs',
        type: 'police_check',
        title: 'Enhanced DBS Police Clearance',
        fileUrl: '/docs/samples/amara_dbs.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 29 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 28 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_daniel',
    userId: 'user_care_daniel',
    name: 'Daniel Alvarez, CNA',
    email: 'daniel.alvarez@kindredcare.org',
    avatarUrl: '/images/caregiver_daniel_avatar_1796058209387.jpg',
    tagline: 'Bilingual Mobility Partner & Errands Companion',
    bio: 'Certified Nursing Assistant fluent in English and Spanish. I specialize in safe transfers, outdoor walks, doctor appointment accompaniment, grocery runs, and joyful afternoon companionship.',
    yearsExperience: 7,
    hourlyRate: 26,
    city: 'Austin, TX',
    country: 'United States',
    serviceRadiusKm: 30,
    languages: ['English', 'Spanish'],
    services: [
      'companionship',
      'errands_transport',
      'daily_living_assistance',
      'light_housekeeping',
      'senior_care'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Saturday', 'Sunday'],
    rating: 4.91,
    reviewCount: 22,
    completedBookingsCount: 47,
    documents: [
      {
        id: 'doc_daniel_id',
        type: 'government_id',
        title: 'Texas Real-ID Driver License',
        fileUrl: '/docs/samples/daniel_id.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 21 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 20 * 86400000).toISOString()
      },
      {
        id: 'doc_daniel_cna',
        type: 'cpr_first_aid',
        title: 'Texas CNA Registry & CPR/AED Certification',
        fileUrl: '/docs/samples/daniel_cna.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 21 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 20 * 86400000).toISOString()
      },
      {
        id: 'doc_daniel_bg',
        type: 'police_check',
        title: 'Texas DPS Criminal Background Clearance',
        fileUrl: '/docs/samples/daniel_bg.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 21 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 20 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_priya',
    userId: 'user_care_priya',
    name: 'Priya Nair',
    email: 'priya.nair@kindredcare.org',
    avatarUrl: '/images/caregiver_priya_avatar_1796058208522.jpg',
    tagline: 'Culturally Attentive Elder Companion & Home Chef',
    bio: 'Trilingual senior care companion experienced in memory support, diabetes-friendly home cooking, medication reminders, and family respite visits so relatives can rest with confidence.',
    yearsExperience: 9,
    hourlyRate: 30,
    city: 'Toronto, Canada',
    country: 'Canada',
    serviceRadiusKm: 25,
    languages: ['English', 'Hindi', 'Urdu'],
    services: [
      'companionship',
      'senior_care',
      'meal_preparation',
      'medication_reminders',
      'respite_care',
      'dementia_support'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Monday', 'Wednesday', 'Thursday', 'Friday', 'Sunday'],
    rating: 4.98,
    reviewCount: 29,
    completedBookingsCount: 61,
    documents: [
      {
        id: 'doc_priya_id',
        type: 'government_id',
        title: 'Canadian Passport Verification',
        fileUrl: '/docs/samples/priya_passport.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 27 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 26 * 86400000).toISOString()
      },
      {
        id: 'doc_priya_cpr',
        type: 'cpr_first_aid',
        title: 'Canadian Red Cross First Aid & Dementia Care Cert',
        fileUrl: '/docs/samples/priya_cert.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 27 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 26 * 86400000).toISOString()
      },
      {
        id: 'doc_priya_bg',
        type: 'police_check',
        title: 'RCMP Vulnerable Sector Police Check',
        fileUrl: '/docs/samples/priya_rcmp.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 27 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 26 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_hana',
    userId: 'user_care_hana',
    name: 'Hana Sato',
    email: 'hana.sato@kindredcare.org',
    avatarUrl: '/images/caregiver_hana_avatar_1796058210258.jpg',
    tagline: 'Gentle Memory Care & Daily Wellness Companion',
    bio: 'Calm, structured care partner trained in cognitive games, music therapy routines, light housekeeping, and comforting daily companionship for aging parents in Singapore.',
    yearsExperience: 5,
    hourlyRate: 29,
    city: 'Singapore',
    country: 'Singapore',
    serviceRadiusKm: 20,
    languages: ['English', 'Mandarin', 'Japanese'],
    services: [
      'companionship',
      'dementia_support',
      'meal_preparation',
      'light_housekeeping',
      'daily_living_assistance'
    ],
    identityVerified: true,
    qualificationVerified: true,
    backgroundCheckPassed: true,
    verificationStatus: 'verified',
    availableDays: ['Tuesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    rating: 4.93,
    reviewCount: 19,
    completedBookingsCount: 39,
    documents: [
      {
        id: 'doc_hana_id',
        type: 'government_id',
        title: 'Singapore NRIC Identity Verification',
        fileUrl: '/docs/samples/hana_id.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 17 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 16 * 86400000).toISOString()
      },
      {
        id: 'doc_hana_bg',
        type: 'police_check',
        title: 'Certificate of Clearance (SPF)',
        fileUrl: '/docs/samples/hana_spf.pdf',
        status: 'verified',
        submittedAt: new Date(Date.now() - 17 * 86400000).toISOString(),
        reviewedAt: new Date(Date.now() - 16 * 86400000).toISOString()
      }
    ]
  },
  {
    id: 'cg_marcus',
    userId: 'user_care_applicant_marcus',
    name: 'Marcus Chen',
    email: 'marcus.chen@kindredcare.org',
    avatarUrl: '/images/caregiver_marcus_avatar_1796058210374.jpg',
    tagline: 'Physical Therapy Assistant & Senior Fitness Companion',
    bio: 'Former sports therapist now specializing in safe mobility routines, fall prevention, walking companionship, and grocery assistance for older adults.',
    yearsExperience: 4,
    hourlyRate: 27,
    city: 'Kirkland, WA',
    country: 'United States',
    serviceRadiusKm: 15,
    languages: ['English', 'Mandarin'],
    services: [
      'companionship',
      'errands_transport',
      'daily_living_assistance'
    ],
    identityVerified: false,
    qualificationVerified: false,
    backgroundCheckPassed: false,
    verificationStatus: 'pending',
    availableDays: ['Monday', 'Thursday', 'Friday'],
    rating: 0,
    reviewCount: 0,
    completedBookingsCount: 0,
    documents: [
      {
        id: 'doc_marcus_id',
        type: 'government_id',
        title: 'Driver License Verification',
        fileUrl: '/docs/samples/marcus_license.pdf',
        status: 'pending',
        submittedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        notes: 'Awaiting administrator identity check.'
      },
      {
        id: 'doc_marcus_cert',
        type: 'nursing_certification',
        title: 'Physical Therapy Assistant Diploma',
        fileUrl: '/docs/samples/marcus_diploma.pdf',
        status: 'pending',
        submittedAt: new Date(Date.now() - 1 * 86400000).toISOString()
      },
      {
        id: 'doc_marcus_bg',
        type: 'police_check',
        title: 'County Criminal Records Check',
        fileUrl: '/docs/samples/marcus_bg.pdf',
        status: 'pending',
        submittedAt: new Date(Date.now() - 1 * 86400000).toISOString()
      }
    ]
  }
];

const SEED_BOOKINGS: Booking[] = [];

const SEED_REVIEWS: Review[] = [
  {
    id: 'rev_01',
    bookingId: 'book_102',
    caregiverId: 'cg_david',
    customerId: 'user_cust_claire',
    customerName: 'Claire Kensington',
    rating: 5,
    comment: 'David is an absolute blessing for my mother Eleanor. He brought so much cheerfulness and genuine patience during their afternoon session. She looked forward to their conversation and felt respected and heard.',
    serviceType: 'companionship',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_02',
    bookingId: 'book_legacy_01',
    caregiverId: 'cg_sarah',
    customerId: 'user_cust_robert',
    customerName: 'Robert Sterling',
    rating: 5,
    comment: 'Sarah’s registered nursing background brings complete peace of mind. Her professionalism, kindness, and meticulous care for my father during his recovery exceeded every expectation.',
    serviceType: 'senior_care',
    createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_03',
    bookingId: 'book_legacy_02',
    caregiverId: 'cg_elena',
    customerId: 'user_cust_miranda',
    customerName: 'Miranda Thorne',
    rating: 5,
    comment: 'Elena cooked a wonderful wholesome Mediterranean meal and assisted my aunt with safe stretching exercises. An exceptional, warm-hearted professional.',
    serviceType: 'meal_preparation',
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_04',
    bookingId: 'book_legacy_03',
    caregiverId: 'cg_amara',
    customerId: 'user_cust_arthur',
    customerName: 'Arthur Pendelton',
    rating: 5,
    comment: 'Amara helped my father regain confidence walking in the garden after knee surgery. Always punctual, gentle, and reassuring.',
    serviceType: 'senior_care',
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_05',
    bookingId: 'book_legacy_04',
    caregiverId: 'cg_priya',
    customerId: 'user_cust_farah',
    customerName: 'Farah Siddiqui',
    rating: 5,
    comment: 'Finding someone who speaks Urdu with my grandmother and prepares fresh low-sodium meals changed everything for our family.',
    serviceType: 'meal_preparation',
    createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_06',
    bookingId: 'book_legacy_05',
    caregiverId: 'cg_daniel',
    customerId: 'user_cust_carlos',
    customerName: 'Carlos Mendez',
    rating: 5,
    comment: 'Daniel drove my dad to two cardiology appointments and stayed patient through waiting rooms. Truly dependable.',
    serviceType: 'errands_transport',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    isModerated: true
  },
  {
    id: 'rev_07',
    bookingId: 'book_legacy_06',
    caregiverId: 'cg_hana',
    customerId: 'user_cust_mei',
    customerName: 'Mei-Ling Tan',
    rating: 5,
    comment: 'Hana brings calm structure to my mother’s afternoons with memory cards and tea. Mum smiles every time she arrives.',
    serviceType: 'dementia_support',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    isModerated: true
  }
];

const SEED_MESSAGES: Message[] = [
  {
    id: 'msg_01',
    conversationId: 'user_care_sarah_user_cust_claire',
    senderId: 'user_cust_claire',
    senderName: 'Claire Kensington',
    senderRole: 'customer',
    recipientId: 'user_care_sarah',
    text: 'Hello Sarah! Eleanor is very excited to meet you for the upcoming visit on Thursday. She prefers chamomile tea around 11 AM.',
    timestamp: new Date(Date.now() - 36 * 3600000).toISOString(),
    read: true
  },
  {
    id: 'msg_02',
    conversationId: 'user_care_sarah_user_cust_claire',
    senderId: 'user_care_sarah',
    senderName: 'Sarah Mitchell, RN',
    senderRole: 'caregiver',
    recipientId: 'user_cust_claire',
    text: 'Wonderful, Claire! Chamomile tea sounds delightful. I have thoroughly reviewed her medication chart and will ensure we take our garden walk comfortably. See you both at 10 AM.',
    timestamp: new Date(Date.now() - 35 * 3600000).toISOString(),
    read: true
  }
];

const SEED_TRANSACTIONS: Transaction[] = [];

const SEED_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 'sub_family_claire',
    userId: 'user_cust_claire',
    planName: 'Family Guardian Membership',
    priceMonthly: 24.00,
    currency: 'USD',
    status: 'trialing',
    trialStartDate: new Date(Date.now() - 10 * 86400000).toISOString(),
    trialEndDate: new Date(Date.now() + 20 * 86400000).toISOString(),
    renewalDate: new Date(Date.now() + 20 * 86400000).toISOString(),
    features: [
      'First-month free trial included',
      '0% platform booking fee discount',
      'Priority caregiver matching',
      'Dedicated family care coordinator',
      '24/7 emergency escalation hotline'
    ]
  }
];

const SEED_EMAIL_LOGS: EmailLog[] = [
  {
    id: 'email_01',
    recipient: 'claire.family@kindredcare.org',
    subject: 'KindredCare International: Your 6-Digit Verification Code',
    type: 'otp_verification',
    status: 'delivered',
    provider: 'gmail_smtp',
    timestamp: new Date(Date.now() - 40 * 86400000).toISOString(),
    otpCodeSnippet: '839201'
  },
  {
    id: 'email_02',
    recipient: 'claire.family@kindredcare.org',
    subject: 'Booking Confirmed: Visit Scheduled with Sarah Mitchell, RN (KND-9841)',
    type: 'booking_confirmation',
    status: 'delivered',
    provider: 'gmail_smtp',
    timestamp: new Date(Date.now() - 2 * 86400000).toISOString()
  }
];

const SEED_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'audit_01',
    actorId: 'user_admin_01',
    actorEmail: OWNER_ADMIN_EMAIL,
    action: 'CAREGIVER_VERIFIED',
    targetType: 'CaregiverProfile',
    targetId: 'cg_sarah',
    timestamp: new Date(Date.now() - 43 * 86400000).toISOString(),
    details: 'Approved RN License #RN604812 and Background Check.'
  },
  {
    id: 'audit_02',
    actorId: 'user_admin_01',
    actorEmail: OWNER_ADMIN_EMAIL,
    action: 'SETTINGS_UPDATE',
    targetType: 'SystemSettings',
    targetId: 'global',
    timestamp: new Date(Date.now() - 15 * 86400000).toISOString(),
    details: 'Configured international multi-currency exchange rates and 30-day trial.'
  }
];

const SEED_DISPUTES: Dispute[] = [
  {
    id: 'disp_01',
    bookingId: 'book_legacy_09',
    bookingCode: 'KND-7712',
    reportedByUserId: 'user_cust_claire',
    reporterRole: 'customer',
    reporterName: 'Claire Kensington',
    againstUserId: 'user_care_applicant_marcus',
    againstName: 'Marcus Chen',
    reason: 'Schedule delay inquiry',
    description: 'Caregiver was delayed by 25 minutes due to heavy highway traffic. Seeking partial time credit adjustment.',
    status: 'resolved',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    resolutionNotes: 'Dispute mediated. 30-minute credit applied to customer account. Both parties satisfied.'
  }
];

class DatabaseManager {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(fileContent);
        // Verify minimal integrity
        if (parsed.users && parsed.caregivers) {
          const legacyBookingIds = new Set(['book_101', 'book_102']);
          const legacyTxIds = new Set(['tx_9841_live', 'tx_8720_live']);
          let dirty =
            (parsed.bookings || []).some((b: Booking) => legacyBookingIds.has(b.id)) ||
            (parsed.transactions || []).some((t: Transaction) => legacyTxIds.has(t.id));

          if (dirty) {
            parsed.bookings = (parsed.bookings || []).filter((b: Booking) => !legacyBookingIds.has(b.id));
            parsed.transactions = (parsed.transactions || []).filter((t: Transaction) => !legacyTxIds.has(t.id));
          }

          // Upgrade legacy /src/assets/images/ and unsplash URLs to local /images/ paths
          for (const u of parsed.users || []) {
            if (typeof u.avatarUrl === 'string' && u.avatarUrl.startsWith('/src/assets/images/')) {
              u.avatarUrl = u.avatarUrl.replace('/src/assets/images/', '/images/');
              dirty = true;
            }
            if (typeof u.avatarUrl === 'string' && u.avatarUrl.includes('unsplash.com')) {
              const seedMatch = SEED_USERS.find((su) => su.id === u.id);
              u.avatarUrl = seedMatch?.avatarUrl || '/images/caregiver_elena_avatar_1792563356911.jpg';
              dirty = true;
            }
          }
          for (const c of parsed.caregivers || []) {
            if (typeof c.avatarUrl === 'string' && c.avatarUrl.startsWith('/src/assets/images/')) {
              c.avatarUrl = c.avatarUrl.replace('/src/assets/images/', '/images/');
              dirty = true;
            }
            if (typeof c.avatarUrl === 'string' && c.avatarUrl.includes('unsplash.com')) {
              const seedMatch = SEED_CAREGIVERS.find((sc) => sc.id === c.id);
              c.avatarUrl = seedMatch?.avatarUrl || '/images/caregiver_marcus_avatar_1796058210374.jpg';
              dirty = true;
            }
          }

          // Migrate admin owner account strictly to OWNER_ADMIN_EMAIL and ensure no other user has admin role
          for (const u of parsed.users || []) {
            if (u.id === 'user_admin_01' && u.email?.toLowerCase() !== OWNER_ADMIN_EMAIL) {
              u.email = OWNER_ADMIN_EMAIL;
              u.name = 'Arslan Ahmad (Owner)';
              u.role = 'admin';
              u.passwordHash = getInitialAdminPasswordHash();
              dirty = true;
            } else if (u.role === 'admin' && u.email?.toLowerCase() !== OWNER_ADMIN_EMAIL) {
              u.role = 'customer';
              dirty = true;
            }
          }
          if (!parsed.users.some((u: User) => u.email?.toLowerCase() === OWNER_ADMIN_EMAIL)) {
            parsed.users.unshift(SEED_USERS[0]);
            dirty = true;
          }

          // Merge any newly seeded users, caregivers, and reviews missing from stored data
          const existingUserIds = new Set((parsed.users || []).map((u: User) => u.id));
          for (const su of SEED_USERS) {
            if (!existingUserIds.has(su.id) && !parsed.users.some((u: User) => u.email?.toLowerCase() === su.email.toLowerCase())) {
              parsed.users.push(su);
              dirty = true;
            }
          }
          const existingCaregiverIds = new Set((parsed.caregivers || []).map((c: CaregiverProfile) => c.id));
          for (const sc of SEED_CAREGIVERS) {
            if (!existingCaregiverIds.has(sc.id)) {
              parsed.caregivers.push(sc);
              dirty = true;
            }
          }
          const existingReviewIds = new Set((parsed.reviews || []).map((r: Review) => r.id));
          parsed.reviews = parsed.reviews || [];
          for (const sr of SEED_REVIEWS) {
            if (!existingReviewIds.has(sr.id)) {
              parsed.reviews.push(sr);
              dirty = true;
            }
          }

          if (dirty) {
            this.saveDataDirect(parsed);
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read existing local-data-store.json, creating fresh seed database:', e);
    }

    const fresh: DatabaseSchema = {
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

  private saveDataDirect(data: DatabaseSchema) {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error persisting database:', e);
    }
  }

  public save() {
    this.saveDataDirect(this.data);
  }

  // --- Users & Auth ---
  public getUsers() {
    return this.data.users;
  }

  public findUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  public findUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public createUser(userData: User & { passwordHash: string }) {
    this.data.users.push(userData);
    this.save();
    return userData;
  }

  public updateUser(id: string, updates: Partial<User & { passwordHash?: string }>) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }

  public deleteUser(id: string) {
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.data.caregivers = this.data.caregivers.filter(c => c.userId !== id);
    this.save();
    return true;
  }

  // --- Caregivers ---
  public getCaregivers() {
    return this.data.caregivers;
  }

  public findCaregiverById(id: string) {
    return this.data.caregivers.find(c => c.id === id);
  }

  public findCaregiverByUserId(userId: string) {
    return this.data.caregivers.find(c => c.userId === userId);
  }

  public createCaregiver(profile: CaregiverProfile) {
    this.data.caregivers.push(profile);
    this.save();
    return profile;
  }

  public updateCaregiver(id: string, updates: Partial<CaregiverProfile>) {
    const idx = this.data.caregivers.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.caregivers[idx] = { ...this.data.caregivers[idx], ...updates };
      this.save();
      return this.data.caregivers[idx];
    }
    return null;
  }

  // --- OTP Verification & Rate Limiting ---
  public storeOTP(email: string, code: string, purpose: 'verification' | 'password_reset') {
    const key = email.toLowerCase();
    const existing = this.data.otps[key];
    const now = Date.now();

    // Check resend rate limit (cooldown 60 seconds)
    if (existing && now - existing.lastSentAt < 60000) {
      const waitSec = Math.ceil((60000 - (now - existing.lastSentAt)) / 1000);
      throw new Error(`Please wait ${waitSec} seconds before requesting a new code.`);
    }

    this.data.otps[key] = {
      email: key,
      code,
      purpose,
      expiresAt: now + 10 * 60 * 1000, // 10 minutes expiry
      attempts: 0,
      lastSentAt: now
    };
    this.save();
  }

  public verifyOTP(email: string, code: string, purpose: 'verification' | 'password_reset') {
    const key = email.toLowerCase();
    const record = this.data.otps[key];
    const now = Date.now();

    if (!record) {
      throw new Error('No active verification code found. Please request a new one.');
    }

    if (record.purpose !== purpose) {
      throw new Error('Invalid code purpose.');
    }

    if (now > record.expiresAt) {
      delete this.data.otps[key];
      this.save();
      throw new Error('Verification code has expired. Please request a fresh one.');
    }

    if (record.attempts >= 5) {
      delete this.data.otps[key];
      this.save();
      throw new Error('Maximum verification attempts exceeded. Please request a new code.');
    }

    if (record.code !== code.trim()) {
      record.attempts += 1;
      this.save();
      const remaining = 5 - record.attempts;
      throw new Error(`Incorrect verification code. ${remaining} attempt(s) remaining.`);
    }

    // Success - consume OTP
    delete this.data.otps[key];
    this.save();
    return true;
  }

  public getLatestOTPRecord(email: string) {
    return this.data.otps[email.toLowerCase()];
  }

  // --- Bookings ---
  public getBookings() {
    return this.data.bookings;
  }

  public findBookingById(id: string) {
    return this.data.bookings.find(b => b.id === id);
  }

  public createBooking(booking: Booking) {
    this.data.bookings.unshift(booking);
    this.save();
    return booking;
  }

  public updateBooking(id: string, updates: Partial<Booking>) {
    const idx = this.data.bookings.findIndex(b => b.id === id);
    if (idx !== -1) {
      this.data.bookings[idx] = { 
        ...this.data.bookings[idx], 
        ...updates, 
        updatedAt: new Date().toISOString() 
      };
      this.save();
      return this.data.bookings[idx];
    }
    return null;
  }

  // --- Reviews ---
  public getReviews() {
    return this.data.reviews;
  }

  public createReview(review: Review) {
    this.data.reviews.unshift(review);
    // Recalculate caregiver rating
    const cgReviews = this.data.reviews.filter(r => r.caregiverId === review.caregiverId);
    const avg = cgReviews.reduce((sum, r) => sum + r.rating, 0) / (cgReviews.length || 1);
    this.updateCaregiver(review.caregiverId, {
      rating: Number(avg.toFixed(2)),
      reviewCount: cgReviews.length
    });
    this.save();
    return review;
  }

  // --- Messages & Conversations ---
  public getMessages() {
    return this.data.messages;
  }

  public addMessage(msg: Message) {
    this.data.messages.push(msg);
    this.save();
    return msg;
  }

  public markMessagesRead(conversationId: string, recipientId: string) {
    let changed = false;
    this.data.messages.forEach(m => {
      if (m.conversationId === conversationId && m.recipientId === recipientId && !m.read) {
        m.read = true;
        changed = true;
      }
    });
    if (changed) this.save();
  }

  // --- Transactions ---
  public getTransactions() {
    return this.data.transactions;
  }

  public addTransaction(tx: Transaction) {
    this.data.transactions.unshift(tx);
    this.save();
    return tx;
  }

  // --- Subscriptions ---
  public getSubscriptions() {
    return this.data.subscriptions;
  }

  public findSubscriptionByUserId(userId: string) {
    return this.data.subscriptions.find(s => s.userId === userId);
  }

  public saveSubscription(sub: Subscription) {
    const idx = this.data.subscriptions.findIndex(s => s.userId === sub.userId);
    if (idx !== -1) {
      this.data.subscriptions[idx] = sub;
    } else {
      this.data.subscriptions.push(sub);
    }
    this.save();
    return sub;
  }

  // --- Email Logs ---
  public getEmailLogs() {
    return this.data.emailLogs;
  }

  public addEmailLog(log: EmailLog) {
    this.data.emailLogs.unshift(log);
    this.save();
    return log;
  }

  // --- Audit Logs ---
  public getAuditLogs() {
    return this.data.auditLogs;
  }

  public addAuditLog(log: AuditLog) {
    this.data.auditLogs.unshift(log);
    this.save();
    return log;
  }

  // --- Disputes ---
  public getDisputes() {
    return this.data.disputes;
  }

  public createDispute(dispute: Dispute) {
    this.data.disputes.unshift(dispute);
    this.save();
    return dispute;
  }

  public updateDispute(id: string, updates: Partial<Dispute>) {
    const idx = this.data.disputes.findIndex(d => d.id === id);
    if (idx !== -1) {
      this.data.disputes[idx] = { ...this.data.disputes[idx], ...updates };
      this.save();
      return this.data.disputes[idx];
    }
    return null;
  }

  // --- Settings ---
  public getSettings() {
    this.data.settings.smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    return this.data.settings;
  }

  public updateSettings(updates: Partial<SystemSettings>) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
    return this.data.settings;
  }
}

export const db = new DatabaseManager();
