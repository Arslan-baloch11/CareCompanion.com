import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Award, 
  CheckCircle2, 
  Mail, 
  Settings, 
  Download, 
  Search, 
  RefreshCw,
  Check,
  Key,
  Calendar,
  Lock
} from 'lucide-react';
import { Booking, CaregiverProfile, Dispute, EmailLog, AuditLog, User, SystemSettings } from '../types/index.ts';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

export const AdminDashboard: React.FC = () => {
  const { formatPrice } = useCurrency();

  const [activeTab, setActiveTab] = useState<'metrics' | 'bookings' | 'queue' | 'users' | 'email_logs' | 'disputes' | 'settings'>('metrics');
  
  // Data states
  const [metrics, setMetrics] = useState<any>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all');
  const [verificationQueue, setVerificationQueue] = useState<CaregiverProfile[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [settings, setSettings] = useState<SystemSettings & { ownerAdminEmail?: string; smtpUser?: string; smtpStatus?: any } | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Inspector helper
  const [inspectEmail, setInspectEmail] = useState<string>('claire.family@kindredcare.org');
  const [inspectedOTP, setInspectedOTP] = useState<any>(null);

  // User search
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');

  // Editable Policy Settings
  const [feePercentInput, setFeePercentInput] = useState<string>('15');
  const [trialDaysInput, setTrialDaysInput] = useState<string>('30');
  const [defaultCurrencyInput, setDefaultCurrencyInput] = useState<string>('USD');
  const [isSavingPolicy, setIsSavingPolicy] = useState<boolean>(false);
  const [policyStatusMessage, setPolicyStatusMessage] = useState<{ success: boolean; text: string } | null>(null);

  // Owner Password Change
  const [currentAdminPassword, setCurrentAdminPassword] = useState<string>('');
  const [newAdminPassword, setNewAdminPassword] = useState<string>('');
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);
  const [passwordStatusMessage, setPasswordStatusMessage] = useState<{ success: boolean; text: string } | null>(null);

  // SMTP Settings (never hardcode credentials in client source)
  const [smtpUser, setSmtpUser] = useState<string>('');
  const [smtpPass, setSmtpPass] = useState<string>('');
  const [testEmailRecipient, setTestEmailRecipient] = useState<string>('');
  const [isTestingSMTP, setIsTestingSMTP] = useState<boolean>(false);
  const [isUpdatingSMTP, setIsUpdatingSMTP] = useState<boolean>(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [resolvingDispute, setResolvingDispute] = useState<Dispute | null>(null);
  const [resolutionNotesInput, setResolutionNotesInput] = useState<string>('');
  const [isResolvingDispute, setIsResolvingDispute] = useState<boolean>(false);

  const fetchAdminData = async () => {
    setIsLoading(true);
    setAccessError(null);
    try {
      const headers = getAuthHeaders();
      const [mRes, bRes, qRes, uRes, eRes, aRes, dRes, sRes, tRes] = await Promise.all([
        fetch(apiUrl('/api/admin/metrics'), { headers }),
        fetch(apiUrl('/api/admin/bookings'), { headers }),
        fetch(apiUrl('/api/admin/verification-queue'), { headers }),
        fetch(apiUrl('/api/admin/users'), { headers }),
        fetch(apiUrl('/api/admin/email-logs'), { headers }),
        fetch(apiUrl('/api/admin/audit-logs'), { headers }),
        fetch(apiUrl('/api/admin/disputes'), { headers }),
        fetch(apiUrl('/api/admin/settings'), { headers }),
        fetch(apiUrl('/api/admin/transactions'), { headers })
      ]);

      if (mRes.status === 401 || mRes.status === 403) {
        const errData = await safeParseJson<any>(mRes);
        setAccessError(errData.error || 'Restricted: Only the verified platform owner can access this console.');
        setIsLoading(false);
        return;
      }

      const [mData, bData, qData, uData, eData, aData, dData, sData, tData] = await Promise.all([
        safeParseJson<any>(mRes),
        safeParseJson<any>(bRes),
        safeParseJson<any>(qRes),
        safeParseJson<any>(uRes),
        safeParseJson<any>(eRes),
        safeParseJson<any>(aRes),
        safeParseJson<any>(dRes),
        safeParseJson<any>(sRes),
        safeParseJson<any>(tRes)
      ]);

      if (mData.success) setMetrics(mData.metrics);
      if (bData.success) setBookings(bData.bookings);
      if (qData.success) setVerificationQueue(qData.queue);
      if (uData.success) setUsers(uData.users);
      if (eData.success) setEmailLogs(eData.emailLogs);
      if (aData.success) setAuditLogs(aData.auditLogs);
      if (dData.success) setDisputes(dData.disputes);
      if (sData.success) {
        setSettings(sData.settings);
        setFeePercentInput(String(sData.settings.platformFeePercent ?? 15));
        setTrialDaysInput(String(sData.settings.freeTrialDays ?? 30));
        setDefaultCurrencyInput(String(sData.settings.defaultCurrency || 'USD'));
        if (sData.settings.smtpUser) {
          setSmtpUser((prev) => prev || sData.settings.smtpUser);
          setTestEmailRecipient((prev) => prev || sData.settings.smtpUser);
        }
      }
      if (tData.success) setTransactions(tData.transactions);
    } catch (e: any) {
      setAccessError(e?.message || 'Unable to load administration console.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleVerifyBadge = async (caregiverId: string, badgeType: string, decision: 'approve' | 'reject', documentId?: string) => {
    try {
      const res = await fetch(apiUrl('/api/admin/verify-caregiver'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ caregiverId, badgeType, decision, documentId })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateBookingStatus = async (bookingId: string, status: string) => {
    try {
      const res = await fetch(apiUrl(`/api/admin/bookings/${bookingId}/status`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(apiUrl(`/api/admin/users/${userId}/status`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenResolveDispute = (dispute: Dispute) => {
    setResolvingDispute(dispute);
    setResolutionNotesInput('');
  };

  const handleConfirmResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingDispute || !resolutionNotesInput.trim()) return;
    setIsResolvingDispute(true);

    try {
      const res = await fetch(apiUrl(`/api/admin/disputes/${resolvingDispute.id}/resolve`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ resolutionNotes: resolutionNotesInput.trim() })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setResolvingDispute(null);
        setResolutionNotesInput('');
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsResolvingDispute(false);
    }
  };

  const handleInspectOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectEmail) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/outbox-inspect?email=${encodeURIComponent(inspectEmail)}`), {
        headers: getAuthHeaders()
      });
      const data = await safeParseJson<any>(res);
      setInspectedOTP(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleTestSMTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTestingSMTP(true);
    setSmtpTestResult(null);
    try {
      const res = await fetch(apiUrl('/api/admin/test-smtp'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          testEmail: testEmailRecipient || smtpUser,
          smtpUser: smtpUser || undefined,
          smtpPass: smtpPass.trim() ? smtpPass : undefined
        })
      });
      const data = await safeParseJson<any>(res);
      setSmtpTestResult(data);
      fetchAdminData();
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.message || 'Test request failed.' });
    } finally {
      setIsTestingSMTP(false);
    }
  };

  const handleUpdateSMTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingSMTP(true);
    setSmtpTestResult(null);
    try {
      const res = await fetch(apiUrl('/api/admin/update-smtp'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ smtpUser, smtpPass })
      });
      const data = await safeParseJson<any>(res);
      if (data.testResult) {
        setSmtpTestResult(data.testResult);
      } else {
        setSmtpTestResult({ success: data.success, message: data.message });
      }
      fetchAdminData();
    } catch (err: any) {
      setSmtpTestResult({ success: false, message: err.message || 'Update failed.' });
    } finally {
      setIsUpdatingSMTP(false);
    }
  };

  const handleSavePolicySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPolicy(true);
    setPolicyStatusMessage(null);
    try {
      const res = await fetch(apiUrl('/api/admin/settings'), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          platformFeePercent: Number(feePercentInput),
          freeTrialDays: Number(trialDaysInput),
          defaultCurrency: defaultCurrencyInput
        })
      });
      const data = await safeParseJson<any>(res);
      if (!res.ok) {
        setPolicyStatusMessage({ success: false, text: data.error || 'Failed to update settings.' });
      } else {
        setPolicyStatusMessage({ success: true, text: 'Platform policy saved.' });
        fetchAdminData();
      }
    } catch (err: any) {
      setPolicyStatusMessage({ success: false, text: err.message || 'Failed to save policy.' });
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleChangeOwnerPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPassword(true);
    setPasswordStatusMessage(null);
    try {
      const res = await fetch(apiUrl('/api/admin/change-password'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          currentPassword: currentAdminPassword || undefined,
          newPassword: newAdminPassword
        })
      });
      const data = await safeParseJson<any>(res);
      if (!res.ok) {
        setPasswordStatusMessage({ success: false, text: data.error || 'Could not update password.' });
      } else {
        setPasswordStatusMessage({ success: true, text: data.message || 'Password updated.' });
        setCurrentAdminPassword('');
        setNewAdminPassword('');
      }
    } catch (err: any) {
      setPasswordStatusMessage({ success: false, text: err.message || 'Password update failed.' });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDownloadCsv = async (type: 'bookings' | 'transactions') => {
    try {
      const res = await fetch(apiUrl(`/api/admin/export/${type}`), { headers: getAuthHeaders() });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kindred_${type}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('CSV export error:', err);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(userSearchQuery.toLowerCase()) || 
    u.email.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(userSearchQuery.toLowerCase())
  );

  const filteredBookings = bookings.filter((b) =>
    bookingStatusFilter === 'all' ? true : b.status === bookingStatusFilter
  );

  if (accessError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Owner Access Restricted</h1>
        <p className="text-xs sm:text-sm text-slate-600">{accessError}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Private Owner Console</span>
            <span>·</span>
            <span>{settings?.ownerAdminEmail || 'Owner Verified'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Global Administration Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Private platform governance: bookings, caregiver credential approvals, live owner balance, and Gmail SMTP.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAdminData()}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadCsv('bookings')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Bookings CSV</span>
          </button>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('metrics')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'metrics' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Executive Metrics
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'bookings' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Bookings ({bookings.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'queue' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Verification Queue</span>
          {verificationQueue.length > 0 && (
            <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {verificationQueue.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'users' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          User Accounts ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('email_logs')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'email_logs' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Email & OTP Delivery
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('disputes')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'disputes' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Disputes & Moderation</span>
          {disputes.filter(d => d.status === 'open').length > 0 && (
            <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {disputes.filter(d => d.status === 'open').length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'settings' ? 'border-amber-600 text-amber-800' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Settings & Security</span>
        </button>
      </div>

      {/* Tab 1: Executive Metrics */}
      {activeTab === 'metrics' && metrics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 bg-white border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500 font-medium">Owner Admin Balance</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-teal-800 mt-1 tabular-nums">
                {formatPrice(metrics.ownerBalance ?? metrics.platformNetFees ?? 0)}
              </div>
              <div className="text-[11px] text-teal-600 mt-0.5">Real net platform balance</div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500 font-medium">Gross Bookings Volume</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
                {formatPrice(metrics.grossRevenue ?? 0)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {metrics.transactionCount || 0} processed payments
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500 font-medium">Verified Caregivers</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">
                {metrics.verifiedCaregivers} / {metrics.totalCaregivers}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{metrics.pendingApprovals} awaiting verification</div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500 font-medium">Customer Accounts</div>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
                {metrics.totalCustomers}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Active family profiles</div>
            </div>
          </div>

          {/* Live Financial Ledger */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Owner Balance & Transaction Ledger</h3>
                <p className="text-xs text-slate-500">
                  Real settled transactions only. Starting balance is {formatPrice(0)} until live bookings are paid.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDownloadCsv('transactions')}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Transactions CSV</span>
              </button>
            </div>

            {transactions.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">{formatPrice(0)}</div>
                <div className="text-xs font-medium text-slate-700">Zero Real Balance — No Transactions Yet</div>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  When a customer completes a booking payment, the real amount and owner net commission will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Booking</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Caregiver</th>
                      <th className="py-2.5 px-3 text-right">Gross Amount</th>
                      <th className="py-2.5 px-3 text-right">Owner Commission</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">{tx.bookingCode}</td>
                        <td className="py-2.5 px-3 text-slate-700">{tx.customerName}</td>
                        <td className="py-2.5 px-3 text-slate-700">{tx.caregiverName}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                          {formatPrice(tx.amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-teal-800">
                          {formatPrice(tx.platformFee || 0)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="text-[10px] font-bold uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Audit Trail preview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Security & Administrative Audit Log</h3>
              <span className="text-xs text-slate-400 font-mono">Immutable Ledger</span>
            </div>

            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-900">{log.action}</span>
                    <p className="text-slate-500">{log.details}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-400 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Real Bookings & Visits Management */}
      {activeTab === 'bookings' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">All Client Bookings & Care Visits</h2>
              <p className="text-xs text-slate-500">Live booking pipeline with real status & payment controls.</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium ${
                    bookingStatusFilter === status
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
              No bookings in this view yet. Real client bookings will appear here immediately once submitted.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Schedule</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Caregiver</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 px-3 text-right">Status Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-semibold text-slate-900">{b.bookingCode}</td>
                      <td className="py-3 px-3 text-slate-600">
                        <div>{b.date} · {b.startTime}</div>
                        <div className="text-[11px] text-slate-400">{b.durationHours}h · {b.city}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">{b.customerName}</div>
                        <div className="text-[11px] text-slate-400">{b.customerEmail}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-800">{b.caregiverName}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatPrice(b.total)}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          b.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                        }`}>
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <select
                          value={b.status}
                          onChange={(e) => handleUpdateBookingStatus(b.id, e.target.value)}
                          className="bg-white border border-slate-300 rounded-md px-2 py-1 text-xs font-medium text-slate-800"
                        >
                          <option value="pending">Pending</option>
                          <option value="accepted">Accepted</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Verification Queue */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-900">
              Caregiver Document Verification Queue ({verificationQueue.length})
            </h2>
          </div>

          {verificationQueue.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
              The verification queue is clear. No pending caregiver credentials.
            </div>
          ) : (
            <div className="space-y-4">
              {verificationQueue.map((cg) => (
                <div key={cg.id} className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={cg.avatarUrl}
                        alt={cg.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{cg.name}</h3>
                        <p className="text-xs text-slate-500">{cg.email} · {cg.city}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Identity Badge button */}
                      <button
                        onClick={() => handleVerifyBadge(cg.id, 'identity', cg.identityVerified ? 'reject' : 'approve')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors ${
                          cg.identityVerified
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {cg.identityVerified ? 'ID Approved' : 'Verify ID'}
                      </button>

                      {/* Qualification Badge button */}
                      <button
                        onClick={() => handleVerifyBadge(cg.id, 'qualification', cg.qualificationVerified ? 'reject' : 'approve')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors ${
                          cg.qualificationVerified
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        {cg.qualificationVerified ? 'Credentials Approved' : 'Verify Credentials'}
                      </button>

                      {/* Background Check button */}
                      <button
                        onClick={() => handleVerifyBadge(cg.id, 'backgroundCheck', cg.backgroundCheckPassed ? 'reject' : 'approve')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-colors ${
                          cg.backgroundCheckPassed
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {cg.backgroundCheckPassed ? 'Criminal Check Passed' : 'Clear Background'}
                      </button>
                    </div>
                  </div>

                  {/* Submitted documents */}
                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                    <span className="font-semibold text-slate-700">Submitted Verification Documents:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {cg.documents.map((doc) => (
                        <div key={doc.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                          <div className="truncate pr-2">
                            <div className="font-medium text-slate-800 truncate">{doc.title}</div>
                            <div className="text-[10px] text-slate-400 capitalize">{doc.type.replace('_', ' ')}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {doc.status !== 'verified' ? (
                              <button
                                onClick={() => handleVerifyBadge(cg.id, doc.type === 'police_check' ? 'backgroundCheck' : 'qualification', 'approve', doc.id)}
                                className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                                title="Approve document"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-700">OK</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: User Accounts */}
      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">User Governance & Access Controls</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by name, email, or role..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Email Verified</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="capitalize font-medium text-slate-700">{u.role}</span>
                    </td>
                    <td className="py-3 px-3">
                      {u.isEmailVerified ? (
                        <span className="text-emerald-700 font-medium flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="text-amber-600 font-medium">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        u.status === 'active' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleUserStatus(u.id, u.status)}
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            u.status === 'active'
                              ? 'text-rose-600 hover:bg-rose-50 border border-rose-200'
                              : 'text-emerald-600 hover:bg-emerald-50 border border-emerald-200'
                          }`}
                        >
                          {u.status === 'active' ? 'Suspend Account' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Email & OTP Delivery Log */}
      {activeTab === 'email_logs' && (
        <div className="space-y-6">
          
          {/* Live Developer OTP Inspector Box */}
          <div className="p-5 bg-teal-50 border border-teal-200 rounded-2xl text-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-teal-700" />
                <h3 className="font-bold text-teal-900 text-sm">Real-Time OTP Inspector</h3>
              </div>
              <span className="text-[11px] text-teal-700 bg-white/70 px-2 py-0.5 rounded border border-teal-200">
                Evaluation & Testing Tool
              </span>
            </div>

            <p className="text-teal-800">
              When SMTP credentials are not yet entered in environment secrets, the platform safely logs verification codes to the developer outbox below for instant evaluation.
            </p>

            <form onSubmit={handleInspectOTP} className="flex gap-2">
              <input
                type="email"
                placeholder="Enter user email to inspect active OTP..."
                value={inspectEmail}
                onChange={(e) => setInspectEmail(e.target.value)}
                className="bg-white border border-teal-300 rounded-lg px-3 py-1.5 flex-1 text-slate-800"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-teal-800 hover:bg-teal-900 text-white font-semibold rounded-lg"
              >
                Inspect Code
              </button>
            </form>

            {inspectedOTP && (
              <div className="p-3 bg-white rounded-lg border border-teal-200 text-teal-950 font-mono text-xs">
                {inspectedOTP.hasActiveCode ? (
                  <div>
                    Active 6-Digit OTP: <strong className="text-teal-800 text-base">{inspectedOTP.codeSnippet}</strong> · Expires in {inspectedOTP.expiresInSec}s · Attempts: {inspectedOTP.attempts}/5
                  </div>
                ) : (
                  <div>No active verification code for {inspectEmail} (Code may have expired or been consumed).</div>
                )}
              </div>
            )}
          </div>

          {/* Delivery Log Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Transactional Delivery Log</h3>
              <span className="text-xs text-slate-500">Sanitized (Credentials Excluded)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2 px-3">Timestamp</th>
                    <th className="py-2 px-3">Recipient</th>
                    <th className="py-2 px-3">Subject</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Provider</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emailLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 font-mono">
                      <td className="py-2.5 px-3 text-slate-400 text-[11px]">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-sans">{log.recipient}</td>
                      <td className="py-2.5 px-3 text-slate-600 font-sans truncate max-w-xs">{log.subject}</td>
                      <td className="py-2.5 px-3 text-slate-500">{log.type}</td>
                      <td className="py-2.5 px-3">
                        <span className="text-[10px] uppercase font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                          {log.provider}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="text-emerald-700 font-semibold flex items-center gap-1 font-sans">
                          <Check className="w-3 h-3" /> Delivered
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab 5: Disputes & Moderation */}
      {activeTab === 'disputes' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Complaints & Dispute Mediation Center</h2>

          {disputes.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl text-xs text-slate-500">
              No active disputes or complaints filed.
            </div>
          ) : (
            <div className="space-y-3">
              {disputes.map((disp) => (
                <div key={disp.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-900 text-sm">
                      {disp.reason} <span className="font-mono text-xs text-slate-400 font-normal">({disp.bookingCode})</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      disp.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {disp.status}
                    </span>
                  </div>

                  <p className="text-slate-600">{disp.description}</p>
                  
                  <div className="text-[11px] text-slate-400">
                    Reported by {disp.reporterName} ({disp.reporterRole}) · Against {disp.againstName}
                  </div>

                  {disp.resolutionNotes && (
                    <div className="p-2 bg-emerald-50 text-emerald-900 border border-emerald-100 rounded text-[11px]">
                      <strong>Resolution:</strong> {disp.resolutionNotes}
                    </div>
                  )}

                  {disp.status !== 'resolved' && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => handleOpenResolveDispute(disp)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                      >
                        Mediate & Resolve Dispute
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Settings & Live Gmail SMTP */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 uppercase tracking-wider">
                <Settings className="w-4 h-4 text-teal-600" />
                <span>Live Transactional Email Service</span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-1">Gmail SMTP & Delivery Configuration</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure real Gmail SMTP delivery to send verification OTPs, booking confirmations, and caregiver notices.
              </p>
            </div>

            {/* Status Indicator */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-teal-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Current SMTP Account</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {settings?.smtpUser || smtpUser || 'Not configured'}
                    </div>
                  </div>
                </div>
                {settings?.smtpStatus?.mode === 'gmail_smtp' ? (
                  <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md">
                    {settings.smtpStatus.verified ? 'Gmail SMTP Verified' : 'Gmail SMTP Configured'}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                    System Outbox Fallback Active
                  </span>
                )}
              </div>

              {settings?.smtpStatus?.lastError && !smtpTestResult && (
                <div className="p-3 rounded-lg text-xs border bg-amber-50 text-amber-900 border-amber-200">
                  <div className="font-bold">SMTP Attention Required</div>
                  <div className="mt-0.5">{settings.smtpStatus.lastError}</div>
                </div>
              )}

              {smtpTestResult && (
                <div className={`p-3 rounded-lg text-xs border ${
                  smtpTestResult.success 
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200' 
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  <div className="font-bold">{smtpTestResult.success ? '✓ Dispatch Successful' : '⚠ Delivery Notice'}</div>
                  <div className="mt-0.5">{smtpTestResult.message}</div>
                </div>
              )}
            </div>

            {/* Credentials Update Form */}
            <form onSubmit={handleUpdateSMTP} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gmail Address (SMTP_USER)</label>
                  <input
                    type="email"
                    required
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gmail 16-Character App Password (SMTP_PASS)
                  </label>
                  <input
                    type="password"
                    required
                    value={smtpPass}
                    onChange={(e) => setSmtpPass(e.target.value)}
                    placeholder="Enter 16-char Gmail App Password"
                    autoComplete="new-password"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-mono focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              {/* Instructions Callout */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                <div className="font-semibold text-slate-800">How Google App Passwords Work:</div>
                <ol className="list-decimal pl-4 space-y-0.5 text-slate-500">
                  <li>Enable <strong>2-Step Verification</strong> on your Google Account (<a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer" className="text-teal-700 underline">myaccount.google.com/security</a>).</li>
                  <li>Visit <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer" className="text-teal-700 underline">myaccount.google.com/apppasswords</a> to generate a 16-character password named "KindredCare".</li>
                  <li>Paste the 16 characters above and click "Save & Test Connection".</li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    value={testEmailRecipient}
                    onChange={(e) => setTestEmailRecipient(e.target.value)}
                    placeholder="Recipient for test email..."
                    className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleTestSMTP}
                    disabled={isTestingSMTP}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs"
                  >
                    {isTestingSMTP ? 'Sending...' : 'Send Test Email'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingSMTP}
                  className="px-5 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-semibold rounded-lg text-xs shadow-sm"
                >
                  {isUpdatingSMTP ? 'Saving...' : 'Save & Verify Settings'}
                </button>
              </div>
            </form>

          </div>

          {/* Editable Platform Policy Settings */}
          {settings && (
            <form onSubmit={handleSavePolicySettings} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">International Financial Policy</h3>
                  <p className="text-slate-500 text-[11px]">Changes apply immediately to new bookings across the platform.</p>
                </div>
                <button
                  type="submit"
                  disabled={isSavingPolicy}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold rounded-lg"
                >
                  {isSavingPolicy ? 'Saving...' : 'Save Policy Settings'}
                </button>
              </div>

              {policyStatusMessage && (
                <div className={`p-3 rounded-lg border ${
                  policyStatusMessage.success ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}>
                  {policyStatusMessage.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <label className="block text-slate-600 font-semibold">Platform Retainage Fee (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={feePercentInput}
                    onChange={(e) => setFeePercentInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900"
                  />
                  <div className="text-[10px] text-slate-400">Waived for Family Trial members</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <label className="block text-slate-600 font-semibold">Free Trial Duration (Days)</label>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={trialDaysInput}
                    onChange={(e) => setTrialDaysInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900"
                  />
                  <div className="text-[10px] text-slate-400">First-month complimentary access</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <label className="block text-slate-600 font-semibold">Base Currency</label>
                  <select
                    value={defaultCurrencyInput}
                    onChange={(e) => setDefaultCurrencyInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono font-bold text-slate-900"
                  >
                    <option value="USD">USD</option>
                    <option value="GBP">GBP</option>
                    <option value="EUR">EUR</option>
                    <option value="CAD">CAD</option>
                    <option value="AUD">AUD</option>
                    <option value="SGD">SGD</option>
                  </select>
                  <div className="text-[10px] text-slate-400">Multi-currency automated fx rates</div>
                </div>
              </div>
            </form>
          )}

          {/* Owner Security & Password Management */}
          <form onSubmit={handleChangeOwnerPassword} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 text-xs">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                <span>Private Owner Security</span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm mt-1">Update Owner Admin Password</h3>
              <p className="text-slate-500 text-[11px]">
                Only <strong>{settings?.ownerAdminEmail || 'the verified owner'}</strong> can access this panel via Google Sign-In or email & password.
              </p>
            </div>

            {passwordStatusMessage && (
              <div className={`p-3 rounded-lg border ${
                passwordStatusMessage.success ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}>
                {passwordStatusMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Current Password (optional if Google signed-in)</label>
                <input
                  type="password"
                  value={currentAdminPassword}
                  onChange={(e) => setCurrentAdminPassword(e.target.value)}
                  placeholder="Enter current owner password"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Owner Password (min 8 characters)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Enter strong new password"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingPassword || newAdminPassword.length < 8}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 disabled:bg-slate-300 text-white font-semibold rounded-lg"
              >
                {isSavingPassword ? 'Updating...' : 'Update Owner Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispute Resolution Modal */}
      {resolvingDispute && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleConfirmResolveDispute} className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Resolve Dispute ({resolvingDispute.bookingCode})</h3>
                <p className="text-xs text-slate-500 mt-0.5">{resolvingDispute.reason}</p>
              </div>
              <button
                type="button"
                onClick={() => setResolvingDispute(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Resolution Notes</label>
              <textarea
                rows={4}
                required
                value={resolutionNotesInput}
                onChange={(e) => setResolutionNotesInput(e.target.value)}
                placeholder="Enter official mediation outcome and any credit/action taken..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResolvingDispute(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isResolvingDispute || !resolutionNotesInput.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg"
              >
                {isResolvingDispute ? 'Resolving...' : 'Mark Resolved'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
