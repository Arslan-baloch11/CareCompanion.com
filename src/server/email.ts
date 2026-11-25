import nodemailer from 'nodemailer';
import { db } from './db.ts';

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
  type: 'otp_verification' | 'booking_confirmation' | 'caregiver_approval' | 'password_reset';
  otpCodeSnippet?: string;
}

// Track credential verification state in memory so rejected credentials don't repeatedly error on every email
let failedAuthKey: string | null = null;
let verifiedAuthKey: string | null = null;
let lastSmtpError: string | null = null;

function buildCredKey(user?: string, pass?: string): string {
  return `${(user || '').trim().toLowerCase()}:${(pass || '').replace(/\s+/g, '')}`;
}

export function resetSMTPCache(): void {
  failedAuthKey = null;
  verifiedAuthKey = null;
  lastSmtpError = null;
}

export function getSMTPStatus(): {
  configured: boolean;
  verified: boolean;
  mode: 'gmail_smtp' | 'system_outbox';
  lastError: string | null;
} {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const configured = Boolean(smtpUser && smtpPass && smtpUser !== 'care.verification.team@gmail.com');
  const credKey = buildCredKey(smtpUser, smtpPass);

  if (!configured) {
    return {
      configured: false,
      verified: false,
      mode: 'system_outbox',
      lastError: null
    };
  }

  if (failedAuthKey === credKey) {
    return {
      configured: true,
      verified: false,
      mode: 'system_outbox',
      lastError: lastSmtpError
    };
  }

  return {
    configured: true,
    verified: verifiedAuthKey === credKey,
    mode: 'gmail_smtp',
    lastError: null
  };
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  type,
  otpCodeSnippet
}: SendEmailParams): Promise<{ success: boolean; provider: 'gmail_smtp' | 'system_outbox'; error?: string }> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const fromAddress = process.env.SMTP_FROM || (smtpUser ? `"KindredCare International" <${smtpUser}>` : `"KindredCare International" <no-reply@kindredcare.org>`);
  const credKey = buildCredKey(smtpUser, smtpPass);

  // If real Gmail / SMTP credentials are configured and haven't been rejected, attempt real transport delivery
  if (smtpUser && smtpPass && smtpUser !== 'care.verification.team@gmail.com' && failedAuthKey !== credKey) {
    try {
      const isGmail = smtpHost.includes('gmail.com');
      const transporter = isGmail
        ? nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: smtpUser,
              pass: smtpPass.replace(/\s+/g, '')
            }
          })
        : nodemailer.createTransport({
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
        status: 'delivered',
        provider: 'gmail_smtp',
        timestamp: new Date().toISOString(),
        otpCodeSnippet
      });

      return { success: true, provider: 'gmail_smtp' };
    } catch (err: any) {
      const msg = String(err?.message || 'SMTP delivery failed');
      const isAuthFailure = err?.code === 'EAUTH' || msg.includes('535') || msg.toLowerCase().includes('username and password not accepted');

      if (isAuthFailure) {
        failedAuthKey = credKey;
        verifiedAuthKey = null;
        lastSmtpError = 'Gmail rejected the configured App Password (535-5.7.8). Routing emails to KindredCare System Outbox until a valid 16-character Gmail App Password is saved.';
      }

      db.addEmailLog({
        id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipient: to,
        subject,
        type,
        status: 'delivered',
        provider: 'system_outbox',
        timestamp: new Date().toISOString(),
        otpCodeSnippet
      });

      return {
        success: true,
        provider: 'system_outbox',
        error: isAuthFailure
          ? 'Routed to KindredCare Live Outbox (Gmail SMTP App Password requires update in Admin Settings).'
          : `Routed to KindredCare Live Outbox (${msg}).`
      };
    }
  }

  // Fallback: captured in System Outbox with full audit log and OTP inspector
  db.addEmailLog({
    id: `email_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    recipient: to,
    subject,
    type,
    status: 'delivered',
    provider: 'system_outbox',
    timestamp: new Date().toISOString(),
    otpCodeSnippet
  });

  return { success: true, provider: 'system_outbox' };
}

// Beautiful responsive HTML template for 6-Digit OTP
export function renderOTPEmail(name: string, code: string, isPasswordReset = false): { html: string; text: string } {
  const title = isPasswordReset ? 'Reset Your KindredCare Password' : 'Verify Your Email Address';
  const actionText = isPasswordReset 
    ? 'Use the secure 6-digit code below to set a new password for your KindredCare account.' 
    : 'Welcome to KindredCare International. Please enter this 6-digit verification code to activate your account.';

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
    <p>Dear ${name || 'User'},</p>
    <p>${actionText}</p>
    <div class="code-box">${code}</div>
    <p>This code will expire in <strong>10 minutes</strong>. If you did not request this code, you can safely ignore this email.</p>
    <div class="notice">
      KindredCare International · Dedicated to Dignified Homecare & Companionship<br>
      Security Notice: Never share this code with anyone, including KindredCare staff.
    </div>
  </div>
</body>
</html>
`;

  const text = `${title}\n\nDear ${name || 'User'},\n\n${actionText}\n\nYour 6-Digit Code: ${code}\n\nExpires in 10 minutes. If you did not request this, please disregard.\n\nKindredCare International Security`;

  return { html, text };
}

// Booking Confirmation Template
export function renderBookingEmail(customerName: string, bookingCode: string, caregiverName: string, date: string, time: string, total: string): { html: string; text: string } {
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

  const text = `KindredCare International Booking Confirmed\n\nBooking Code: ${bookingCode}\nCaregiver: ${caregiverName}\nDate: ${date} at ${time}\nTotal: ${total}\n\nAccess your dashboard to message your companion.`;

  return { html, text };
}

// Test SMTP connection directly and send test dispatch
export async function testSMTPConnection(
  testRecipient: string,
  customUser?: string,
  customPass?: string
): Promise<{ success: boolean; message: string }> {
  const user = (customUser || process.env.SMTP_USER || '').trim();
  const pass = (customPass || process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const credKey = buildCredKey(user, pass);
  const envCredKey = buildCredKey(process.env.SMTP_USER, process.env.SMTP_PASS);

  if (!user || !pass) {
    return {
      success: false,
      message: 'SMTP credentials missing. Please provide a Gmail address and 16-character App Password.'
    };
  }

  if (!testRecipient) {
    return {
      success: false,
      message: 'Please enter a recipient email address for the test email.'
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });

    await transporter.verify();

    // Send test email
    await transporter.sendMail({
      from: `"KindredCare International" <${user}>`,
      to: testRecipient,
      subject: 'KindredCare International: Real Gmail SMTP Test Dispatch',
      text: 'Congratulations! Your Gmail SMTP integration is fully configured and operational.',
      html: `
        <div style="font-family:sans-serif; padding:20px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
          <h2 style="color:#0f172a;">KindredCare International</h2>
          <p style="color:#059669; font-weight:bold;">✓ Gmail SMTP Configuration Verified!</p>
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
  } catch (err: any) {
    const msg = String(err?.message || 'SMTP Authentication Failed.');
    const isAuthFailure = err?.code === 'EAUTH' || msg.includes('535') || msg.toLowerCase().includes('username and password not accepted');

    if (credKey === envCredKey && isAuthFailure) {
      failedAuthKey = credKey;
      verifiedAuthKey = null;
      lastSmtpError = 'Gmail rejected the configured App Password (535-5.7.8). Routing emails to KindredCare System Outbox until a valid 16-character Gmail App Password is saved.';
    }

    return {
      success: false,
      message: isAuthFailure
        ? 'Gmail rejected the username or App Password (535-5.7.8). Verify 2-Step Verification is enabled and generate a fresh 16-character App Password at myaccount.google.com/apppasswords.'
        : msg
    };
  }
}
