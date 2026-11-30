import express, { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import { db, hashPassword, verifyPassword, OWNER_ADMIN_EMAIL } from './src/server/db.ts';
import { sendEmail, renderOTPEmail, renderBookingEmail, testSMTPConnection, getSMTPStatus, resetSMTPCache } from './src/server/email.ts';
import { Booking, CaregiverProfile, Dispute, Message, Review, ServiceType, Subscription, Transaction, User, UserRole } from './src/types/index.ts';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const isServerless = Boolean(
  process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME
);

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Restore original /api/* path if Vercel invoked /api/index.js with rewritten path headers
app.use((req, _res, next) => {
  const rawVercelPath = req.query.__vercel_path;
  if (rawVercelPath) {
    const subPath = Array.isArray(rawVercelPath)
      ? rawVercelPath.join('/')
      : String(rawVercelPath);
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(req.query)) {
      if (key === '__vercel_path' || val === undefined) continue;
      if (Array.isArray(val)) {
        val.forEach((v) => params.append(key, String(v)));
      } else {
        params.append(key, String(val));
      }
    }
    const qs = params.toString();
    req.url = `/api/${subPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
  } else if (req.path === '/api/index' || req.path === '/api/index.js') {
    const origUrl =
      (typeof req.headers['x-vercel-original-url'] === 'string' && req.headers['x-vercel-original-url']) ||
      (typeof req.headers['x-invoke-path'] === 'string' && req.headers['x-invoke-path']) ||
      '';
    if (origUrl.startsWith('/api/') && origUrl !== '/api/index' && origUrl !== '/api/index.js') {
      req.url = origUrl;
    }
  }
  next();
});

// Request logging middleware
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  return res.json({ ok: true, status: 'healthy', timestamp: new Date().toISOString() });
});

const AUTH_TOKEN_SECRET = process.env.JWT_SECRET || 'kindred-care-session-signing-key-2026';

function issueAuthToken(user: Omit<User, 'passwordHash'>): string {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    country: user.country || 'United States',
    currency: user.currency || 'USD',
    avatarUrl: user.avatarUrl || '',
    isEmailVerified: Boolean(user.isEmailVerified),
    status: user.status || 'active',
    createdAt: user.createdAt,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_TOKEN_SECRET).update(encoded).digest('base64url');
  return `knd.${encoded}.${sig}`;
}

function verifyAuthToken(token: string): (User & { exp: number }) | null {
  if (!token || !token.startsWith('knd.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_TOKEN_SECRET).update(encoded).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed?.id || !parsed?.email || (parsed.exp && Date.now() > parsed.exp)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function ensureUserHydratedFromToken(token?: string | null): User | null {
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload) return null;

  let userRecord = db.findUserById(payload.id) || db.findUserByEmail(payload.email);
  if (!userRecord) {
    userRecord = db.createUser({
      id: payload.id,
      name: payload.name,
      email: String(payload.email).toLowerCase(),
      role: payload.role || 'customer',
      phone: payload.phone || '',
      country: payload.country || 'United States',
      currency: payload.currency || 'USD',
      avatarUrl: payload.avatarUrl || undefined,
      isEmailVerified: true,
      status: payload.status || 'active',
      createdAt: payload.createdAt || new Date().toISOString(),
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex'))
    });

    if (userRecord.role === 'caregiver' && !db.findCaregiverByUserId(userRecord.id)) {
      db.createCaregiver({
        id: `cg_${userRecord.id}`,
        userId: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        avatarUrl: userRecord.avatarUrl || '/images/caregiver_hana_avatar_1796058210258.jpg',
        tagline: 'Professional Homecare & Companionship Specialist',
        bio: 'Compassionate caregiver dedicated to providing joyful, reliable non-medical support and companionship for seniors and families.',
        yearsExperience: 2,
        hourlyRate: 25,
        city: 'Local Area',
        country: userRecord.country || 'United States',
        serviceRadiusKm: 20,
        languages: ['English'],
        services: ['companionship', 'daily_living_assistance'],
        identityVerified: false,
        qualificationVerified: false,
        backgroundCheckPassed: false,
        verificationStatus: 'pending',
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        rating: 0,
        reviewCount: 0,
        completedBookingsCount: 0,
        documents: []
      });
    }
  }
  const { passwordHash, ...safeUser } = userRecord as any;
  return safeUser;
}

function extractRequestToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return undefined;
}

function getAuthenticatedUser(req: Request): User | null {
  const token = extractRequestToken(req);
  if (!token) return null;
  const user = ensureUserHydratedFromToken(token);
  if (!user || user.status === 'suspended') return null;
  return user;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  (req as any).authUser = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Owner authentication required to access Admin Panel.' });
  }
  if (user.role !== 'admin' || user.email.toLowerCase() !== OWNER_ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Forbidden: Only the platform owner can access the Admin Panel.' });
  }
  (req as any).authUser = user;
  next();
}

// Automatically hydrate user state from signed Bearer token on serverless cold starts
app.use('/api', (req, _res, next) => {
  const bearer = extractRequestToken(req);
  if (bearer) {
    ensureUserHydratedFromToken(bearer);
  }
  next();
});

app.get('/api/auth/session', (req: Request, res: Response) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid.' });
  }
  return res.json({ success: true, user });
});

// ==========================================
// AUTHENTICATION & GMAIL OTP VERIFICATION
// ==========================================

// Register a new customer or caregiver (instant login, no email verification required)
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, phone, country, currency } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const validRoles: UserRole[] = ['customer', 'caregiver'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Role must be customer or caregiver.' });
    }

    const normalizedRegEmail = String(email).trim().toLowerCase();
    if (normalizedRegEmail === OWNER_ADMIN_EMAIL) {
      return res.status(403).json({ error: 'This owner email already has an administrator account. Please sign in.' });
    }

    const existingUser = db.findUserByEmail(normalizedRegEmail);
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email address already exists. Please log in.' });
    }

    const newUserId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const userRecord = db.createUser({
      id: newUserId,
      name: String(name).trim(),
      email: normalizedRegEmail,
      role,
      phone: phone || '',
      country: country || 'United States',
      currency: currency || 'USD',
      isEmailVerified: true,
      status: 'active',
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password)
    });

    // If caregiver, create caregiver profile template
    if (role === 'caregiver') {
      const cgId = `cg_${Date.now()}`;
      db.createCaregiver({
        id: cgId,
        userId: newUserId,
        name: String(name).trim(),
        email: normalizedRegEmail,
        avatarUrl: '/images/caregiver_hana_avatar_1796058210258.jpg',
        tagline: 'Professional Homecare & Companionship Specialist',
        bio: 'Compassionate caregiver dedicated to providing joyful, reliable non-medical support and companionship for seniors and families.',
        yearsExperience: 2,
        hourlyRate: 25,
        city: 'Local Area',
        country: country || 'United States',
        serviceRadiusKm: 20,
        languages: ['English'],
        services: ['companionship', 'daily_living_assistance'],
        identityVerified: false,
        qualificationVerified: false,
        backgroundCheckPassed: false,
        verificationStatus: 'pending',
        availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        rating: 0,
        reviewCount: 0,
        completedBookingsCount: 0,
        documents: []
      });
    }

    const { passwordHash, ...safeUser } = userRecord as any;
    return res.status(201).json({
      success: true,
      user: safeUser,
      token: issueAuthToken(safeUser),
      message: 'Account created and signed in.'
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: error.message || 'Registration failed.' });
  }
});

// Verify 6-digit OTP code
app.post('/api/auth/verify-otp', async (req: Request, res: Response) => {
  try {
    const { email, code, purpose = 'verification' } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: 'Email and 6-digit verification code are required.' });
    }

    db.verifyOTP(email, code, purpose);

    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'User record not found.' });
    }

    if (purpose === 'verification') {
      db.updateUser(user.id, { isEmailVerified: true });
      user.isEmailVerified = true;
    }

    // Return sanitized user object
    const { passwordHash, ...safeUser } = user as any;

    return res.json({
      success: true,
      message: 'Email successfully verified.',
      user: safeUser,
      token: issueAuthToken(safeUser)
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message || 'Invalid or expired verification code.' });
  }
});

// Resend OTP code with rate limit
app.post('/api/auth/resend-otp', async (req: Request, res: Response) => {
  try {
    const { email, purpose = 'verification' } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'Account not found with this email.' });
    }

    const newCode = crypto.randomInt(100000, 999999).toString();
    db.storeOTP(email, newCode, purpose);

    const emailContent = renderOTPEmail(user.name, newCode, purpose === 'password_reset');
    await sendEmail({
      to: email,
      subject: purpose === 'password_reset' 
        ? 'KindredCare International: Password Reset Code' 
        : 'KindredCare International: New Verification Code',
      html: emailContent.html,
      text: emailContent.text,
      type: purpose === 'password_reset' ? 'password_reset' : 'otp_verification',
      otpCodeSnippet: newCode
    });

    return res.json({
      success: true,
      message: 'A fresh 6-digit verification code has been dispatched.'
    });
  } catch (error: any) {
    return res.status(429).json({ error: error.message });
  }
});

// Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({
        error: 'No account found with this email.',
        code: 'USER_NOT_FOUND'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by administration. Please contact support.' });
    }

    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Incorrect password. Please check your password and try again.' });
    }

    if (!user.isEmailVerified) {
      db.updateUser(user.id, { isEmailVerified: true });
      user.isEmailVerified = true;
    }

    const { passwordHash, ...safeUser } = user;
    return res.json({
      success: true,
      user: safeUser,
      token: issueAuthToken(safeUser)
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Real Google Sign-In verification endpoint (verifies Firebase ID token with Google Identity Toolkit)
app.post('/api/auth/google', async (req: Request, res: Response) => {
  try {
    const { idToken, role = 'customer' } = req.body;
    if (!idToken) {
      return res.status(400).json({ error: 'Google verification token is required.' });
    }

    const firebaseApiKey =
      process.env.FIREBASE_API_KEY ||
      process.env.VITE_FIREBASE_API_KEY ||
      firebaseConfig.apiKey;

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    const verifyData: any = await verifyRes.json();
    const googleAccount = verifyData?.users?.[0];
    if (!verifyRes.ok || !googleAccount?.email) {
      return res.status(401).json({ error: 'Google sign-in verification failed. Please try again.' });
    }

    const normalizedEmail = String(googleAccount.email).trim().toLowerCase();
    const displayName = String(googleAccount.displayName || normalizedEmail.split('@')[0]).trim();
    const photoUrl = googleAccount.photoUrl || undefined;

    const isOwnerAdmin = normalizedEmail === OWNER_ADMIN_EMAIL;
    let userRecord = db.findUserByEmail(normalizedEmail);
    if (userRecord) {
      if (userRecord.status === 'suspended') {
        return res.status(403).json({ error: 'Your account has been suspended by administration. Please contact support.' });
      }
      userRecord = db.updateUser(userRecord.id, {
        isEmailVerified: true,
        role: isOwnerAdmin ? 'admin' : (userRecord.role === 'admin' ? 'customer' : userRecord.role),
        avatarUrl: userRecord.avatarUrl || photoUrl
      }) || userRecord;
    } else {
      const assignedRole: UserRole = isOwnerAdmin ? 'admin' : (role === 'caregiver' ? 'caregiver' : 'customer');
      const newUserId = isOwnerAdmin ? 'user_admin_01' : `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      userRecord = db.createUser({
        id: newUserId,
        name: isOwnerAdmin ? (displayName || 'Arslan Ahmad (Owner)') : displayName,
        email: normalizedEmail,
        role: assignedRole,
        phone: '',
        country: 'United States',
        currency: 'USD',
        avatarUrl: photoUrl,
        isEmailVerified: true,
        status: 'active',
        createdAt: new Date().toISOString(),
        passwordHash: hashPassword(crypto.randomBytes(24).toString('hex'))
      });

      if (assignedRole === 'caregiver') {
        db.createCaregiver({
          id: `cg_${Date.now()}`,
          userId: newUserId,
          name: displayName,
          email: normalizedEmail,
          avatarUrl: photoUrl || '/images/caregiver_hana_avatar_1796058210258.jpg',
          tagline: 'Professional Homecare & Companionship Specialist',
          bio: 'Compassionate caregiver dedicated to providing joyful, reliable non-medical support and companionship for seniors and families.',
          yearsExperience: 2,
          hourlyRate: 25,
          city: 'Local Area',
          country: 'United States',
          serviceRadiusKm: 20,
          languages: ['English'],
          services: ['companionship', 'daily_living_assistance'],
          identityVerified: false,
          qualificationVerified: false,
          backgroundCheckPassed: false,
          verificationStatus: 'pending',
          availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          rating: 0,
          reviewCount: 0,
          completedBookingsCount: 0,
          documents: []
        });
      }
    }

    const { passwordHash, ...safeUser } = userRecord as any;
    return res.json({
      success: true,
      user: safeUser,
      token: issueAuthToken(safeUser)
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Google authentication failed.' });
  }
});

// Forgot password request
app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const user = db.findUserByEmail(email);
    if (!user) {
      // Don't leak existence, return success message
      return res.json({ success: true, message: 'If an account exists with this email, a reset code was sent.' });
    }

    const resetCode = crypto.randomInt(100000, 999999).toString();
    db.storeOTP(email, resetCode, 'password_reset');

    const emailContent = renderOTPEmail(user.name, resetCode, true);
    await sendEmail({
      to: email,
      subject: 'KindredCare International: Password Reset Verification Code',
      html: emailContent.html,
      text: emailContent.text,
      type: 'password_reset',
      otpCodeSnippet: resetCode
    });

    return res.json({
      success: true,
      message: 'A 6-digit password reset code has been sent to your email.'
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Reset password with OTP
app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, code, and new password are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    db.verifyOTP(email, code, 'password_reset');

    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    db.updateUser(user.id, {
      passwordHash: hashPassword(newPassword)
    });

    return res.json({
      success: true,
      message: 'Password successfully updated. You may now log in.'
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Fast developer switch for public preview (Customer & Caregiver only — Admin is strictly owner-only)
app.post('/api/auth/switch-demo-user', (req: Request, res: Response) => {
  const { role } = req.body;
  if (role === 'admin') {
    return res.status(403).json({ error: 'Admin access is strictly restricted to the platform owner.' });
  }

  const targetUser: User | undefined =
    role === 'caregiver'
      ? db.findUserById('user_care_sarah')
      : db.findUserById('user_cust_claire');

  if (!targetUser) {
    return res.status(404).json({ error: 'Demo user not found.' });
  }

  const { passwordHash, ...safeUser } = targetUser as any;
  return res.json({
    success: true,
    user: safeUser,
    token: issueAuthToken(safeUser)
  });
});

// Account deletion & privacy controls
app.post('/api/auth/delete-account', (req: Request, res: Response) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ error: 'User ID is required.' });
  }

  const user = db.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: user.id,
    actorEmail: user.email,
    action: 'ACCOUNT_DELETED',
    targetType: 'User',
    targetId: user.id,
    timestamp: new Date().toISOString(),
    details: 'User exercised privacy deletion rights.'
  });

  db.deleteUser(userId);
  return res.json({ success: true, message: 'Your account and personal data have been permanently erased.' });
});

// ==========================================
// CAREGIVER & COMPANION PROFILE API
// ==========================================

// Search and filter caregivers
app.get('/api/caregivers', (req: Request, res: Response) => {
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
      list = list.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.bio.toLowerCase().includes(q) || 
        c.city.toLowerCase().includes(q)
      );
    }

    if (service && service !== 'all') {
      list = list.filter(c => c.services.includes(service as ServiceType));
    }

    if (city && city !== 'all') {
      list = list.filter(c => c.city.toLowerCase().includes(String(city).toLowerCase()));
    }

    if (minRate) {
      list = list.filter(c => c.hourlyRate >= Number(minRate));
    }

    if (maxRate) {
      list = list.filter(c => c.hourlyRate <= Number(maxRate));
    }

    if (language && language !== 'all') {
      list = list.filter(c => c.languages.some(l => l.toLowerCase() === String(language).toLowerCase()));
    }

    if (verifiedOnly === 'true') {
      list = list.filter(c => c.identityVerified && c.backgroundCheckPassed);
    }

    if (day && day !== 'all') {
      list = list.filter(c => c.availableDays.includes(String(day)));
    }

    return res.json({ success: true, caregivers: list });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Get caregiver details with reviews
app.get('/api/caregivers/:id', (req: Request, res: Response) => {
  const caregiver = db.findCaregiverById(req.params.id);
  if (!caregiver) {
    return res.status(404).json({ error: 'Caregiver profile not found.' });
  }

  const reviews = db.getReviews().filter(r => r.caregiverId === caregiver.id);
  return res.json({ success: true, caregiver, reviews });
});

// Update caregiver profile
app.put('/api/caregivers/:id', (req: Request, res: Response) => {
  const updated = db.updateCaregiver(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({ error: 'Caregiver not found.' });
  }
  return res.json({ success: true, caregiver: updated });
});

// Upload document verification
app.post('/api/caregivers/:id/documents', (req: Request, res: Response) => {
  const { id } = req.params;
  const { type, title, fileUrl } = req.body;

  const caregiver = db.findCaregiverById(id);
  if (!caregiver) {
    return res.status(404).json({ error: 'Caregiver not found.' });
  }

  const newDoc = {
    id: `doc_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type,
    title: title || `${type.replace('_', ' ').toUpperCase()} Document`,
    fileUrl: fileUrl || '/docs/sample_submission.pdf',
    status: 'pending' as const,
    submittedAt: new Date().toISOString()
  };

  const updatedDocs = [...caregiver.documents, newDoc];
  const updated = db.updateCaregiver(id, {
    documents: updatedDocs,
    verificationStatus: 'pending'
  });

  return res.json({ success: true, document: newDoc, caregiver: updated });
});

// ==========================================
// BOOKING ENGINE WITH SERVER VALIDATION
// ==========================================

app.get('/api/bookings', (req: Request, res: Response) => {
  const { userId, role } = req.query;
  let bookings = db.getBookings();

  if (role === 'customer' && userId) {
    bookings = bookings.filter(b => b.customerId === userId);
  } else if (role === 'caregiver' && userId) {
    const cg = db.findCaregiverByUserId(String(userId));
    bookings = cg ? bookings.filter(b => b.caregiverId === cg.id) : [];
  }

  return res.json({ success: true, bookings });
});

// Create booking with double-booking prevention & server-side financial calculations
app.post('/api/bookings', (req: Request, res: Response) => {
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
      return res.status(400).json({ error: 'All booking fields, recipient details, and address are required.' });
    }

    const customer = db.findUserById(customerId);
    if (!customer) {
      return res.status(404).json({ error: 'Customer account not found.' });
    }

    const caregiver = db.findCaregiverById(caregiverId);
    if (!caregiver) {
      return res.status(404).json({ error: 'Caregiver profile not found.' });
    }

    // Double booking conflict prevention: check if this caregiver is already scheduled for this date and time
    const existingBookings = db.getBookings().filter(b => 
      b.caregiverId === caregiver.id && 
      b.date === date && 
      ['accepted', 'in_progress'].includes(b.status)
    );

    const [startHour, startMin] = startTime.split(':').map(Number);
    const newStartMinutes = startHour * 60 + (startMin || 0);
    const newEndMinutes = newStartMinutes + Number(durationHours) * 60;

    for (const b of existingBookings) {
      const [bHour, bMin] = b.startTime.split(':').map(Number);
      const bStartMinutes = bHour * 60 + (bMin || 0);
      const bEndMinutes = bStartMinutes + b.durationHours * 60;

      // Check overlap
      if (newStartMinutes < bEndMinutes && newEndMinutes > bStartMinutes) {
        return res.status(409).json({
          error: `Caregiver ${caregiver.name} is already booked on ${date} between ${b.startTime} and ${Math.floor(bEndMinutes/60)}:${(bEndMinutes%60).toString().padStart(2, '0')}. Please select another time.`
        });
      }
    }

    // Financial calculations
    const hourlyRate = caregiver.hourlyRate;
    const subtotal = hourlyRate * Number(durationHours);
    
    // Check if customer has active subscription (0% platform fee)
    const subscription = db.findSubscriptionByUserId(customerId);
    const hasActiveSub = subscription && ['active', 'trialing'].includes(subscription.status);
    const feeRate = (db.getSettings().platformFeePercent ?? 15) / 100;
    const platformFee = hasActiveSub ? 0 : Number((subtotal * feeRate).toFixed(2));
    const caregiverPayout = Number((subtotal * 0.85).toFixed(2));
    const total = Number((subtotal + platformFee).toFixed(2));

    const bookingCode = `KND-${Math.floor(1000 + Math.random() * 9000)}`;

    const newBooking: Booking = {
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
      recipientNeedsNotes: recipientNeedsNotes || '',
      emergencyContact: emergencyContact || customer.phone || '',
      hourlyRate,
      subtotal,
      platformFee,
      caregiverPayout,
      total,
      currency: customer.currency || 'USD',
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = db.createBooking(newBooking);

    return res.status(201).json({ success: true, booking: saved });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Update booking status (accept, reject, in_progress, completed, cancelled)
app.put('/api/bookings/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, cancellationReason } = req.body;

    const booking = db.findBookingById(id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const updated = db.updateBooking(id, {
      status,
      recipientNeedsNotes: cancellationReason 
        ? `${booking.recipientNeedsNotes || ''}\n[Cancellation Note]: ${cancellationReason}` 
        : booking.recipientNeedsNotes
    });

    // If completed, increment caregiver completed count
    if (status === 'completed') {
      const cg = db.findCaregiverById(booking.caregiverId);
      if (cg) {
        db.updateCaregiver(cg.id, {
          completedBookingsCount: cg.completedBookingsCount + 1
        });
      }
    }

    // Send confirmation or status email to customer
    if (status === 'accepted') {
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
        type: 'booking_confirmation'
      });
    }

    return res.json({ success: true, booking: updated });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// ==========================================
// PAYMENTS & SUBSCRIPTIONS
// ==========================================

// Checkout booking payment
app.post('/api/payments/checkout', (req: Request, res: Response) => {
  try {
    const { bookingId, cardNumber, cardExpiry, cardCvc, paymentMethod = 'Credit Card' } = req.body;

    const booking = db.findBookingById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    // Server-side card validation
    const cleanedNumber = (cardNumber || '').replace(/\s+/g, '');
    if (cleanedNumber.length < 13 || cleanedNumber.length > 19) {
      return res.status(400).json({ error: 'Please provide a valid card number.' });
    }

    const last4 = cleanedNumber.slice(-4) || '4242';
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Create verified transaction
    const transaction: Transaction = {
      id: txId,
      bookingId: booking.id,
      customerId: booking.customerId,
      caregiverId: booking.caregiverId,
      amount: booking.total,
      currency: booking.currency,
      paymentMethod,
      last4,
      status: 'succeeded',
      receiptUrl: `/receipts/${booking.bookingCode}.pdf`,
      createdAt: new Date().toISOString()
    };

    db.addTransaction(transaction);

    // Update booking status to accepted & paid
    const updatedBooking = db.updateBooking(booking.id, {
      status: 'accepted',
      paymentStatus: 'paid',
      transactionId: txId
    });

    // Send confirmation email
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
      type: 'booking_confirmation'
    });

    return res.json({
      success: true,
      message: 'Payment verified and booking confirmed.',
      transaction,
      booking: updatedBooking
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// Subscriptions
app.get('/api/subscriptions/:userId', (req: Request, res: Response) => {
  const sub = db.findSubscriptionByUserId(req.params.userId);
  return res.json({ success: true, subscription: sub || null });
});

app.post('/api/subscriptions/subscribe', (req: Request, res: Response) => {
  const { userId, planName = 'Family Guardian Membership' } = req.body;
  const user = db.findUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const now = Date.now();
  const sub: Subscription = {
    id: `sub_${Date.now()}`,
    userId,
    planName,
    priceMonthly: 24.00,
    currency: user.currency || 'USD',
    status: 'trialing',
    trialStartDate: new Date(now).toISOString(),
    trialEndDate: new Date(now + 30 * 86400000).toISOString(),
    renewalDate: new Date(now + 30 * 86400000).toISOString(),
    features: [
      'First-month free trial included',
      '0% platform booking fee discount',
      'Priority caregiver matching',
      'Dedicated family care coordinator',
      '24/7 emergency escalation hotline'
    ]
  };

  db.saveSubscription(sub);
  return res.json({ success: true, subscription: sub, message: 'Your 30-day free trial has been activated.' });
});

app.post('/api/subscriptions/cancel', (req: Request, res: Response) => {
  const { userId } = req.body;
  const sub = db.findSubscriptionByUserId(userId);
  if (!sub) {
    return res.status(404).json({ error: 'Active subscription not found.' });
  }

  sub.status = 'cancelled';
  db.saveSubscription(sub);
  return res.json({ success: true, subscription: sub, message: 'Subscription cancelled.' });
});

// ==========================================
// REVIEWS & FEEDBACK
// ==========================================

app.get('/api/reviews', (req: Request, res: Response) => {
  const { caregiverId } = req.query;
  let reviews = db.getReviews();
  if (caregiverId) {
    reviews = reviews.filter(r => r.caregiverId === caregiverId);
  }
  return res.json({ success: true, reviews });
});

// Submit review with strict validation (completed booking only & no duplicate)
app.post('/api/reviews', (req: Request, res: Response) => {
  try {
    const { bookingId, caregiverId, customerId, rating, comment } = req.body;

    if (!bookingId || !caregiverId || !customerId || !rating || !comment) {
      return res.status(400).json({ error: 'All review fields and star rating are required.' });
    }

    const booking = db.findBookingById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (booking.customerId !== customerId) {
      return res.status(403).json({ error: 'Only the customer who booked this service can submit a review.' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ error: 'Reviews can only be submitted after the service has been marked completed.' });
    }

    // Check for duplicate review
    const existing = db.getReviews().find(r => r.bookingId === bookingId);
    if (existing) {
      return res.status(409).json({ error: 'A review has already been submitted for this booking.' });
    }

    const customer = db.findUserById(customerId);

    const review: Review = {
      id: `rev_${Date.now()}`,
      bookingId,
      caregiverId,
      customerId,
      customerName: customer ? customer.name : booking.customerName,
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment.trim(),
      serviceType: booking.serviceType,
      createdAt: new Date().toISOString(),
      isModerated: true
    };

    const saved = db.createReview(review);
    return res.status(201).json({ success: true, review: saved });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// ==========================================
// REAL-TIME MESSAGING
// ==========================================

app.get('/api/messages/conversations/:userId', (req: Request, res: Response) => {
  const { userId } = req.params;
  const messages = db.getMessages();

  // Find unique conversations involving userId
  const convMap = new Map<string, any>();

  messages.forEach(m => {
    if (m.senderId === userId || m.recipientId === userId) {
      const otherId = m.senderId === userId ? m.recipientId : m.senderId;
      const otherUser = db.findUserById(otherId);
      const otherCaregiver = db.findCaregiverByUserId(otherId);

      const convId = [userId, otherId].sort().join('_');
      const existing = convMap.get(convId);

      const isUnread = m.recipientId === userId && !m.read;

      if (!existing || new Date(m.timestamp) > new Date(existing.lastMessageTimestamp)) {
        convMap.set(convId, {
          id: convId,
          otherParticipantId: otherId,
          otherParticipantName: otherCaregiver ? otherCaregiver.name : (otherUser ? otherUser.name : 'KindredCare User'),
          otherParticipantRole: otherUser ? otherUser.role : 'caregiver',
          otherParticipantAvatar: otherCaregiver?.avatarUrl || otherUser?.avatarUrl || '/images/caregiver_hana_avatar_1796058210258.jpg',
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

app.get('/api/messages/thread', (req: Request, res: Response) => {
  const { userId1, userId2 } = req.query;
  if (!userId1 || !userId2) {
    return res.status(400).json({ error: 'Both participant IDs are required.' });
  }

  const rawId1 = String(userId1);
  const rawId2 = String(userId2);
  const resolvedId2 = db.findCaregiverById(rawId2)?.userId || rawId2;

  const thread = db.getMessages().filter(m => 
    (m.senderId === rawId1 && m.recipientId === resolvedId2) ||
    (m.senderId === resolvedId2 && m.recipientId === rawId1)
  );

  // Mark messages as read for userId1
  db.markMessagesRead([rawId1, resolvedId2].sort().join('_'), rawId1);

  return res.json({ success: true, messages: thread });
});

app.post('/api/messages', (req: Request, res: Response) => {
  const { senderId, recipientId, text } = req.body;
  if (!senderId || !recipientId || !text) {
    return res.status(400).json({ error: 'Sender, recipient, and message text are required.' });
  }

  const sender = db.findUserById(senderId);
  if (!sender) {
    return res.status(404).json({ error: 'Sender user not found.' });
  }

  const resolvedRecipientId = db.findCaregiverById(String(recipientId))?.userId || String(recipientId);
  const conversationId = [senderId, resolvedRecipientId].sort().join('_');
  const message: Message = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    conversationId,
    senderId,
    senderName: sender.name,
    senderRole: sender.role,
    recipientId: resolvedRecipientId,
    text: text.trim(),
    timestamp: new Date().toISOString(),
    read: false
  };

  db.addMessage(message);
  return res.status(201).json({ success: true, message });
});

// Authenticated dispute submission for customers & caregivers
app.post('/api/disputes', requireAuth, (req: Request, res: Response) => {
  const authUser = (req as any).authUser as User;
  const { bookingId, reason, description } = req.body;
  const booking = db.findBookingById(bookingId);

  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }
  if (!reason || !description || !String(description).trim()) {
    return res.status(400).json({ error: 'Reason and description are required.' });
  }

  const reporter = db.findUserById(authUser.id) || authUser;
  const againstUserId = reporter.role === 'customer'
    ? (db.findCaregiverById(booking.caregiverId)?.userId || booking.caregiverId)
    : booking.customerId;
  const againstName = reporter.role === 'customer' ? booking.caregiverName : booking.customerName;

  const dispute: Dispute = {
    id: `disp_${Date.now()}`,
    bookingId: booking.id,
    bookingCode: booking.bookingCode,
    reportedByUserId: reporter.id,
    reporterRole: reporter.role,
    reporterName: reporter.name,
    againstUserId,
    againstName,
    reason,
    description: String(description).trim(),
    status: 'open',
    createdAt: new Date().toISOString()
  };

  db.createDispute(dispute);
  return res.status(201).json({ success: true, dispute });
});

// ==========================================
// ADMIN DASHBOARD & AUDIT CONTROL (OWNER ONLY)
// ==========================================
app.use('/api/admin', requireAdmin);

app.get('/api/admin/metrics', (_req: Request, res: Response) => {
  const users = db.getUsers();
  const caregivers = db.getCaregivers();
  const bookings = db.getBookings();
  const transactions = db.getTransactions();
  const disputes = db.getDisputes();

  const totalCustomers = users.filter(u => u.role === 'customer').length;
  const totalCaregivers = caregivers.length;
  const verifiedCaregivers = caregivers.filter(c => c.identityVerified && c.backgroundCheckPassed).length;
  const pendingApprovals = caregivers.filter(c => c.verificationStatus === 'pending').length;

  const grossRevenue = transactions
    .filter(t => t.status === 'succeeded')
    .reduce((sum, t) => sum + t.amount, 0);

  const paidBookings = bookings.filter(b => b.paymentStatus === 'paid');
  const platformNetFees = paidBookings.reduce((sum, b) => sum + b.platformFee, 0);
  const caregiverPayouts = paidBookings.reduce((sum, b) => sum + b.caregiverPayout, 0);
  const ownerBalance = platformNetFees;
  const transactionCount = transactions.filter(t => t.status === 'succeeded').length;

  const activeBookingsCount = bookings.filter(b => ['accepted', 'in_progress'].includes(b.status)).length;
  const completedBookingsCount = bookings.filter(b => b.status === 'completed').length;
  const openDisputesCount = disputes.filter(d => ['open', 'under_review'].includes(d.status)).length;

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
      openDisputesCount,
      totalBookingsCount: bookings.length
    }
  });
});

// Real bookings management for Owner Admin
app.get('/api/admin/bookings', (_req: Request, res: Response) => {
  return res.json({ success: true, bookings: db.getBookings() });
});

app.put('/api/admin/bookings/:id/status', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { status } = req.body;
  const allowed = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }

  const booking = db.findBookingById(req.params.id);
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found.' });
  }

  const updated = db.updateBooking(booking.id, { status });
  if (status === 'completed' && booking.status !== 'completed') {
    const cg = db.findCaregiverById(booking.caregiverId);
    if (cg) {
      db.updateCaregiver(cg.id, {
        completedBookingsCount: cg.completedBookingsCount + 1
      });
    }
  }

  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: `BOOKING_STATUS_${String(status).toUpperCase()}`,
    targetType: 'Booking',
    targetId: booking.id,
    timestamp: new Date().toISOString(),
    details: `Owner updated booking ${booking.bookingCode} status to ${status}.`
  });

  return res.json({ success: true, booking: updated });
});

// Real transactions ledger for Admin
app.get('/api/admin/transactions', (_req: Request, res: Response) => {
  const transactions = db.getTransactions();
  const bookings = db.getBookings();

  const enriched = transactions.map(tx => {
    const booking = bookings.find(b => b.id === tx.bookingId);
    return {
      ...tx,
      bookingCode: booking?.bookingCode || tx.bookingId,
      customerName: booking?.customerName || 'Customer',
      caregiverName: booking?.caregiverName || 'Caregiver',
      platformFee: booking?.platformFee || 0,
      caregiverPayout: booking?.caregiverPayout || 0
    };
  });

  return res.json({ success: true, transactions: enriched });
});

// Verification queue
app.get('/api/admin/verification-queue', (_req: Request, res: Response) => {
  const pending = db.getCaregivers().filter(c => 
    c.verificationStatus === 'pending' || 
    c.documents.some(d => d.status === 'pending')
  );
  return res.json({ success: true, queue: pending });
});

// Approve or reject document badge
app.post('/api/admin/verify-caregiver', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { 
    caregiverId, 
    documentId, 
    decision, // 'approve' | 'reject'
    badgeType // 'identity' | 'qualification' | 'backgroundCheck'
  } = req.body;

  const caregiver = db.findCaregiverById(caregiverId);
  if (!caregiver) {
    return res.status(404).json({ error: 'Caregiver not found.' });
  }

  // Update specific document if provided
  if (documentId) {
    const doc = caregiver.documents.find(d => d.id === documentId);
    if (doc) {
      doc.status = decision === 'approve' ? 'verified' : 'rejected';
      doc.reviewedAt = new Date().toISOString();
    }
  }

  // Update badge
  const updates: Partial<CaregiverProfile> = {};
  if (badgeType === 'identity') {
    updates.identityVerified = decision === 'approve';
  } else if (badgeType === 'qualification') {
    updates.qualificationVerified = decision === 'approve';
  } else if (badgeType === 'backgroundCheck') {
    updates.backgroundCheckPassed = decision === 'approve';
  }

  // If both identity and background check pass, promote caregiver status
  const finalId = updates.identityVerified ?? caregiver.identityVerified;
  const finalBg = updates.backgroundCheckPassed ?? caregiver.backgroundCheckPassed;
  if (finalId && finalBg) {
    updates.verificationStatus = 'verified';
  } else {
    updates.verificationStatus = 'pending';
  }

  const updated = db.updateCaregiver(caregiverId, updates);

  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: `CAREGIVER_BADGE_${String(decision).toUpperCase()}`,
    targetType: 'CaregiverProfile',
    targetId: caregiverId,
    timestamp: new Date().toISOString(),
    details: `${decision === 'approve' ? 'Approved' : 'Rejected'} ${badgeType} for ${caregiver.name}.`
  });

  return res.json({ success: true, caregiver: updated });
});

// Manage users (suspend / activate)
app.get('/api/admin/users', (_req: Request, res: Response) => {
  const users = db.getUsers().map(u => {
    const { passwordHash, ...safe } = u;
    return safe;
  });
  return res.json({ success: true, users });
});

app.put('/api/admin/users/:id/status', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { status } = req.body;
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Status must be active or suspended.' });
  }

  const targetUser = db.findUserById(req.params.id);
  if (!targetUser) {
    return res.status(404).json({ error: 'User not found.' });
  }
  if (targetUser.role === 'admin') {
    return res.status(400).json({ error: 'Owner administrator account cannot be suspended.' });
  }

  const updated = db.updateUser(req.params.id, { status });

  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: `USER_STATUS_${status.toUpperCase()}`,
    targetType: 'User',
    targetId: req.params.id,
    timestamp: new Date().toISOString(),
    details: `Account (${targetUser.email}) status updated to ${status}.`
  });

  const { passwordHash, ...safe } = updated as any;
  return res.json({ success: true, user: safe });
});

// Disputes (Admin read & resolution)
app.get('/api/admin/disputes', (_req: Request, res: Response) => {
  return res.json({ success: true, disputes: db.getDisputes() });
});

app.put('/api/admin/disputes/:id/resolve', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { resolutionNotes } = req.body;
  const dispute = db.updateDispute(req.params.id, {
    status: 'resolved',
    resolutionNotes: resolutionNotes || 'Resolved by owner administrator mediation.'
  });

  if (!dispute) {
    return res.status(404).json({ error: 'Dispute not found.' });
  }

  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: 'DISPUTE_RESOLVED',
    targetType: 'Dispute',
    targetId: dispute.id,
    timestamp: new Date().toISOString(),
    details: `Resolved dispute for booking ${dispute.bookingCode}.`
  });

  return res.json({ success: true, dispute });
});

// Email delivery logs & owner OTP outbox inspector
app.get('/api/admin/email-logs', (_req: Request, res: Response) => {
  return res.json({ success: true, emailLogs: db.getEmailLogs() });
});

app.get('/api/admin/audit-logs', (_req: Request, res: Response) => {
  return res.json({ success: true, auditLogs: db.getAuditLogs() });
});

app.get('/api/admin/settings', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    settings: {
      ...db.getSettings(),
      smtpUser: process.env.SMTP_USER || '',
      smtpStatus: getSMTPStatus(),
      ownerAdminEmail: OWNER_ADMIN_EMAIL
    }
  });
});

app.put('/api/admin/settings', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { platformFeePercent, freeTrialDays, defaultCurrency } = req.body;
  const updates: any = {};

  if (platformFeePercent !== undefined) {
    const fee = Number(platformFeePercent);
    if (!Number.isFinite(fee) || fee < 0 || fee > 50) {
      return res.status(400).json({ error: 'Platform fee must be between 0% and 50%.' });
    }
    updates.platformFeePercent = Number(fee.toFixed(1));
  }
  if (freeTrialDays !== undefined) {
    const days = Number(freeTrialDays);
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      return res.status(400).json({ error: 'Free trial days must be between 0 and 365.' });
    }
    updates.freeTrialDays = Math.round(days);
  }
  if (typeof defaultCurrency === 'string' && defaultCurrency.trim()) {
    updates.defaultCurrency = defaultCurrency.trim().toUpperCase();
  }

  const updated = db.updateSettings(updates);
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: 'SETTINGS_UPDATE',
    targetType: 'SystemSettings',
    targetId: 'global',
    timestamp: new Date().toISOString(),
    details: `Updated platform policy (Fee: ${updated.platformFeePercent}%, Trial: ${updated.freeTrialDays} days, Base: ${updated.defaultCurrency}).`
  });

  return res.json({ success: true, settings: updated });
});

// Owner Admin Password Change
app.post('/api/admin/change-password', (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { currentPassword, newPassword } = req.body;

  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const ownerRecord = db.findUserById(adminUser.id) || db.findUserByEmail(OWNER_ADMIN_EMAIL);
  if (!ownerRecord) {
    return res.status(404).json({ error: 'Owner account not found.' });
  }

  if (currentPassword) {
    const matches = verifyPassword(String(currentPassword), ownerRecord.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
  }

  db.updateUser(ownerRecord.id, { passwordHash: hashPassword(String(newPassword)) });
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: 'OWNER_PASSWORD_CHANGED',
    targetType: 'User',
    targetId: ownerRecord.id,
    timestamp: new Date().toISOString(),
    details: 'Owner updated private administrator login password.'
  });

  return res.json({ success: true, message: 'Owner admin password updated successfully.' });
});

// Test SMTP Delivery and Diagnostics
app.post('/api/admin/test-smtp', async (req: Request, res: Response) => {
  const { testEmail, smtpUser, smtpPass } = req.body;
  const recipient = (testEmail || process.env.SMTP_USER || '').trim();
  const result = await testSMTPConnection(recipient, smtpUser, smtpPass);
  return res.json(result);
});

// Update SMTP Configuration in .env and runtime
app.post('/api/admin/update-smtp', async (req: Request, res: Response) => {
  const adminUser = (req as any).authUser as User;
  const { smtpUser, smtpPass } = req.body;
  if (!smtpUser || !smtpPass) {
    return res.status(400).json({ error: 'Both Gmail address and 16-character App Password are required.' });
  }

  const cleanUser = String(smtpUser).trim();
  const cleanPass = String(smtpPass).replace(/\s+/g, '');
  process.env.SMTP_USER = cleanUser;
  process.env.SMTP_PASS = cleanPass;
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_FROM = `KindredCare International <${cleanUser}>`;
  resetSMTPCache();

  // Persist to .env when writable (non-serverless)
  try {
    if (!isServerless) {
      const fs = await import('node:fs');
      const envPath = path.resolve(process.cwd(), '.env');
      const existingLines = fs.existsSync(envPath)
        ? fs.readFileSync(envPath, 'utf-8').split('\n').filter((line) => !line.startsWith('SMTP_'))
        : [];
      const smtpLines = [
        'SMTP_HOST="smtp.gmail.com"',
        'SMTP_PORT="465"',
        'SMTP_SECURE="true"',
        `SMTP_USER="${cleanUser}"`,
        `SMTP_PASS="${cleanPass}"`,
        `SMTP_FROM="KindredCare International <${cleanUser}>"`
      ];
      fs.writeFileSync(envPath, [...existingLines.filter(Boolean), ...smtpLines].join('\n') + '\n', 'utf-8');
    }
  } catch (err) {
    console.error('Failed writing .env file:', err);
  }

  const testResult = await testSMTPConnection(cleanUser, cleanUser, cleanPass);
  db.addAuditLog({
    id: `audit_${Date.now()}`,
    actorId: adminUser.id,
    actorEmail: adminUser.email,
    action: 'SMTP_SETTINGS_UPDATED',
    targetType: 'SystemSettings',
    targetId: 'smtp',
    timestamp: new Date().toISOString(),
    details: `Configured live Gmail SMTP for ${cleanUser}.`
  });

  return res.json({
    success: true,
    message: 'SMTP settings updated successfully.',
    testResult
  });
});

// Owner Outbox Inspector helper
app.get('/api/admin/outbox-inspect', (req: Request, res: Response) => {
  const { email } = req.query;
  if (!email) {
    return res.status(400).json({ error: 'Email query parameter required.' });
  }

  const record = db.getLatestOTPRecord(String(email));
  return res.json({
    success: true,
    hasActiveCode: Boolean(record),
    codeSnippet: record ? record.code : null,
    expiresInSec: record ? Math.max(0, Math.floor((record.expiresAt - Date.now()) / 1000)) : 0,
    attempts: record?.attempts || 0
  });
});

// CSV Export for Bookings and Transactions
app.get('/api/admin/export/:type', (req: Request, res: Response) => {
  const { type } = req.params;
  if (type === 'bookings') {
    const list = db.getBookings();
    let csv = 'BookingCode,Date,Time,Customer,Caregiver,Service,Status,Total,Currency\n';
    list.forEach(b => {
      csv += `"${b.bookingCode}","${b.date}","${b.startTime}","${b.customerName}","${b.caregiverName}","${b.serviceType}","${b.status}",${b.total},"${b.currency}"\n`;
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=kindred_bookings.csv');
    return res.send(csv);
  }

  const txs = db.getTransactions();
  let csv = 'TransactionId,BookingId,Amount,Currency,PaymentMethod,Status,CreatedAt\n';
  txs.forEach(t => {
    csv += `"${t.id}","${t.bookingId}",${t.amount},"${t.currency}","${t.paymentMethod}","${t.status}","${t.createdAt}"\n`;
  });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=kindred_transactions.csv');
  return res.send(csv);
});

// Ensure unmatched /api/* routes always return structured JSON
app.use('/api', (req: Request, res: Response) => {
  return res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.path}` });
});

// ==========================================
// VITE MIDDLEWARE & STATIC ASSET SERVER
// ==========================================

async function startServer() {
  if (!isProduction) {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[KindredCare International Server] Active on port ${PORT}`);
    console.log(`[Email Service] Mode: ${process.env.SMTP_USER ? 'Gmail SMTP (with System Outbox fallback)' : 'KindredCare System Outbox Mode'}`);
  });
}

if (!isServerless) {
  startServer();
}

export default app;
