export type UserRole = 'customer' | 'caregiver' | 'admin';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type BookingStatus = 
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ServiceType = 
  | 'companionship'
  | 'senior_care'
  | 'daily_living_assistance'
  | 'meal_preparation'
  | 'medication_reminders'
  | 'errands_transport'
  | 'light_housekeeping'
  | 'dementia_support'
  | 'respite_care';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  country: string;
  currency: string;
  avatarUrl?: string;
  isEmailVerified: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface CaregiverDocument {
  id: string;
  type: 'government_id' | 'nursing_certification' | 'police_check' | 'cpr_first_aid';
  title: string;
  fileUrl: string;
  status: VerificationStatus;
  submittedAt: string;
  reviewedAt?: string;
  notes?: string;
}

export interface CaregiverProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string;
  tagline: string;
  bio: string;
  yearsExperience: number;
  hourlyRate: number; // in base USD
  city: string;
  country: string;
  serviceRadiusKm: number;
  languages: string[];
  services: ServiceType[];
  identityVerified: boolean;
  qualificationVerified: boolean;
  backgroundCheckPassed: boolean;
  verificationStatus: VerificationStatus;
  availableDays: string[]; // ['Monday', 'Tuesday', ...]
  rating: number;
  reviewCount: number;
  completedBookingsCount: number;
  documents: CaregiverDocument[];
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  caregiverId: string;
  caregiverName: string;
  caregiverAvatar: string;
  serviceType: ServiceType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationHours: number;
  isRecurring: boolean;
  recurringFrequency?: 'weekly' | 'biweekly';
  address: string;
  city: string;
  recipientName: string;
  recipientNeedsNotes?: string;
  emergencyContact: string;
  hourlyRate: number;
  subtotal: number;
  platformFee: number;
  caregiverPayout: number;
  total: number;
  currency: string;
  status: BookingStatus;
  paymentStatus: 'paid' | 'pending' | 'refunded';
  transactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  caregiverId: string;
  customerId: string;
  customerName: string;
  rating: number; // 1 to 5
  comment: string;
  serviceType: ServiceType;
  createdAt: string;
  isModerated: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  text: string;
  timestamp: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  bookingId?: string;
  lastMessage?: string;
  lastMessageTimestamp?: string;
  unreadCount: number;
  otherParticipant: {
    id: string;
    name: string;
    role: UserRole;
    avatarUrl?: string;
  };
}

export interface Transaction {
  id: string;
  bookingId: string;
  customerId: string;
  caregiverId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  last4: string;
  status: 'succeeded' | 'refunded' | 'failed';
  receiptUrl: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  planName: string;
  priceMonthly: number;
  currency: string;
  status: 'trialing' | 'active' | 'cancelled';
  trialStartDate: string;
  trialEndDate: string;
  renewalDate: string;
  features: string[];
}

export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  type: 'otp_verification' | 'booking_confirmation' | 'caregiver_approval' | 'password_reset';
  status: 'delivered' | 'pending' | 'failed';
  provider: 'gmail_smtp' | 'system_outbox';
  timestamp: string;
  otpCodeSnippet?: string; // only shown to admin in development outbox for zero-hassle testing
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
  details: string;
}

export interface Dispute {
  id: string;
  bookingId: string;
  bookingCode: string;
  reportedByUserId: string;
  reporterRole: UserRole;
  reporterName: string;
  againstUserId: string;
  againstName: string;
  reason: string;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  createdAt: string;
  resolutionNotes?: string;
}

export interface SystemSettings {
  defaultCurrency: string;
  platformFeePercent: number; // e.g. 15%
  freeTrialDays: number; // e.g. 30
  supportedCurrencies: {
    code: string;
    symbol: string;
    rateAgainstUSD: number;
    name: string;
  }[];
  smtpConfigured: boolean;
  smtpUser?: string;
  smtpStatus?: {
    configured: boolean;
    verified: boolean;
    mode: 'gmail_smtp' | 'system_outbox';
    lastError: string | null;
  };
}
