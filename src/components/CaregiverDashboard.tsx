import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Award, 
  CheckCircle2, 
  Calendar, 
  Clock, 
  DollarSign, 
  Upload, 
  MessageSquare, 
  FileText, 
  AlertCircle,
  Play,
  Check,
  X,
  Edit2,
  Save,
  ChevronRight
} from 'lucide-react';
import { Booking, CaregiverDocument, CaregiverProfile } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface CaregiverDashboardProps {
  onOpenChatWithCustomer: (customerId: string, customerName: string) => void;
}

export const CaregiverDashboard: React.FC<CaregiverDashboardProps> = ({ onOpenChatWithCustomer }) => {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  const [profile, setProfile] = useState<CaregiverProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Profile Edit State
  const [isEditingRate, setIsEditingRate] = useState<boolean>(false);
  const [hourlyRateInput, setHourlyRateInput] = useState<number>(32);
  const [taglineInput, setTaglineInput] = useState<string>('');
  const [bioInput, setBioInput] = useState<string>('');

  // Document Upload State
  const [isUploadingDoc, setIsUploadingDoc] = useState<boolean>(false);
  const [docType, setDocType] = useState<CaregiverDocument['type']>('government_id');
  const [docTitle, setDocTitle] = useState<string>('');

  const fetchCaregiverData = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const res = await fetch(apiUrl('/api/caregivers'));
      const data = await safeParseJson<any>(res);
      if (data.success) {
        // Find profile belonging to this user or fallback to Sarah Mitchell demo
        const match = data.caregivers.find((c: CaregiverProfile) => c.userId === user.id) || data.caregivers[0];
        setProfile(match);
        setHourlyRateInput(match.hourlyRate);
        setTaglineInput(match.tagline);
        setBioInput(match.bio);

        // Fetch bookings
        const bRes = await fetch(apiUrl(`/api/bookings?userId=${user.id}&role=caregiver`), { headers: getAuthHeaders() });
        const bData = await safeParseJson<any>(bRes);
        if (bData.success) {
          setBookings(bData.bookings);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCaregiverData();
  }, [user]);

  const handleUpdateBookingStatus = async (bookingId: string, status: Booking['status']) => {
    try {
      const res = await fetch(apiUrl(`/api/bookings/${bookingId}/status`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        fetchCaregiverData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    try {
      const res = await fetch(apiUrl(`/api/caregivers/${profile.id}`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          hourlyRate: Number(hourlyRateInput),
          tagline: taglineInput,
          bio: bioInput
        })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setProfile(data.caregiver);
        setIsEditingRate(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleDay = async (day: string) => {
    if (!profile) return;
    const currentDays = [...profile.availableDays];
    const exists = currentDays.includes(day);
    const updated = exists ? currentDays.filter(d => d !== day) : [...currentDays, day];

    try {
      const res = await fetch(apiUrl(`/api/caregivers/${profile.id}`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ availableDays: updated })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setProfile(data.caregiver);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !docTitle) return;

    try {
      const res = await fetch(apiUrl(`/api/caregivers/${profile.id}/documents`), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          type: docType,
          title: docTitle,
          fileUrl: `/uploads/${docType}_${Date.now()}.pdf`
        })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setProfile(data.caregiver);
        setIsUploadingDoc(false);
        setDocTitle('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Metrics
  const totalEarned = bookings
    .filter(b => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + b.caregiverPayout, 0);

  const pendingRequests = bookings.filter(b => b.status === 'pending');
  const activeVisits = bookings.filter(b => ['accepted', 'in_progress'].includes(b.status));

  if (isLoading || !profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-slate-100 animate-pulse rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Top Welcome & Verification Alert */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{profile.name}</h1>
              {profile.verificationStatus === 'verified' ? (
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Companion
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                  Verification Pending
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{profile.tagline}</p>
          </div>
        </div>

        {/* Rate & Quick Edit button */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-slate-500 font-medium">Your Hourly Rate</div>
            <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
              {formatPrice(profile.hourlyRate)}/hr
            </div>
          </div>
          <button
            onClick={() => setIsEditingRate(!isEditingRate)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Profile Edit Drawer if open */}
      {isEditingRate && (
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900 text-sm">Update Professional Rate & Bio</h3>
            <button onClick={() => setIsEditingRate(false)} className="text-slate-400 hover:text-slate-700">✕</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hourly Rate (USD base)</label>
              <input
                type="number"
                value={hourlyRateInput}
                onChange={(e) => setHourlyRateInput(Number(e.target.value))}
                min={15}
                max={150}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={taglineInput}
                onChange={(e) => setTaglineInput(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Care Philosophy & Experience Bio</label>
            <textarea
              rows={3}
              value={bioInput}
              onChange={(e) => setBioInput(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsEditingRate(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveProfile}
              className="px-5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg flex items-center gap-1.5 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500 font-medium">Net Payouts Earned</div>
          <div className="text-2xl font-bold font-mono text-teal-800 mt-1 tabular-nums">
            {formatPrice(totalEarned)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">85% caregiver share credited</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500 font-medium">Pending Requests</div>
          <div className="text-2xl font-bold font-mono text-amber-600 mt-1 tabular-nums">
            {pendingRequests.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Awaiting your approval</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500 font-medium">Active & Upcoming</div>
          <div className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            {activeVisits.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Scheduled visits</div>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs text-slate-500 font-medium">Completed Visits</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">
            {profile.completedBookingsCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Verified service sessions</div>
        </div>
      </div>

      {/* Pending Booking Requests Section */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Booking Requests Awaiting Response ({pendingRequests.length})
        </h2>

        {pendingRequests.length === 0 ? (
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
            No pending booking requests at this time.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map((b) => (
              <div key={b.id} className="p-4 bg-white border border-amber-200 rounded-xl shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{b.customerName}</span>
                    <span className="font-mono text-slate-400">({b.bookingCode})</span>
                    <span className="bg-amber-50 text-amber-800 font-semibold px-2 py-0.5 rounded text-[10px]">
                      REQUESTED
                    </span>
                  </div>
                  <div className="text-slate-600">
                    <strong>{b.date}</strong> at <strong>{b.startTime}</strong> ({b.durationHours} hrs) · {b.serviceType.replace('_', ' ')}
                  </div>
                  <div className="text-slate-500">
                    Recipient: <strong className="text-slate-800">{b.recipientName}</strong> · Address: {b.address}
                  </div>
                  {b.recipientNeedsNotes && (
                    <div className="text-slate-600 bg-slate-50 p-2 rounded text-[11px] italic">
                      "{b.recipientNeedsNotes}"
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                  <button
                    onClick={() => onOpenChatWithCustomer(b.customerId, b.customerName)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                    <span>Message</span>
                  </button>

                  <button
                    onClick={() => handleUpdateBookingStatus(b.id, 'rejected')}
                    className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Decline</span>
                  </button>

                  <button
                    onClick={() => handleUpdateBookingStatus(b.id, 'accepted')}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg flex items-center gap-1 shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept Request</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active & Scheduled Visits Workflow */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Scheduled & Active Visits ({activeVisits.length})
        </h2>

        {activeVisits.length === 0 ? (
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
            No visits currently scheduled. Keep your availability calendar updated.
          </div>
        ) : (
          <div className="space-y-3">
            {activeVisits.map((b) => (
              <div key={b.id} className="p-4 bg-white border border-slate-200 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{b.customerName}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      b.status === 'in_progress' ? 'bg-blue-100 text-blue-800 animate-pulse' : 'bg-teal-50 text-teal-800'
                    }`}>
                      {b.status === 'in_progress' ? 'VISIT IN PROGRESS' : 'CONFIRMED'}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    <strong>{b.date}</strong> at <strong>{b.startTime}</strong> ({b.durationHours} hrs)
                  </div>
                  <div className="text-slate-500">
                    Recipient: {b.recipientName} · Location: {b.address}
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                  <button
                    onClick={() => onOpenChatWithCustomer(b.customerId, b.customerName)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                    <span>Chat</span>
                  </button>

                  {b.status === 'accepted' && (
                    <button
                      onClick={() => handleUpdateBookingStatus(b.id, 'in_progress')}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1 shadow-xs"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start Visit</span>
                    </button>
                  )}

                  {b.status === 'in_progress' && (
                    <button
                      onClick={() => handleUpdateBookingStatus(b.id, 'completed')}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg flex items-center gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Completed</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Availability Management */}
      <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Weekly Schedule & Day Availability</h2>
          <p className="text-xs text-slate-500">Select the days you are available to accept companion bookings.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
          {daysOfWeek.map((day) => {
            const isAvail = profile.availableDays.includes(day);
            return (
              <button
                key={day}
                onClick={() => handleToggleDay(day)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  isAvail 
                    ? 'bg-teal-50 border-teal-300 text-teal-900 font-bold shadow-xs' 
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs">{day.slice(0, 3)}</div>
                <div className="text-[10px] mt-1 uppercase font-semibold">
                  {isAvail ? 'Active' : 'Off'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Verification Upload Section */}
      <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Credential & Document Verification</h2>
            <p className="text-xs text-slate-500">
              Submit proof of identity, background check, and nursing/CPR credentials to earn verified badges.
            </p>
          </div>
          <button
            onClick={() => setIsUploadingDoc(!isUploadingDoc)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap self-start"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Submit Document</span>
          </button>
        </div>

        {isUploadingDoc && (
          <form onSubmit={handleUploadDocument} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Category</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                >
                  <option value="government_id">Government Photo ID / Passport</option>
                  <option value="nursing_certification">Nursing / Health License</option>
                  <option value="police_check">Criminal Background Clearance Certificate</option>
                  <option value="cpr_first_aid">CPR & First Aid Certificate</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Document Title / Certificate #</label>
                <input
                  type="text"
                  placeholder="e.g. State Nursing Board #RN604812"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsUploadingDoc(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs"
              >
                Upload for Review
              </button>
            </div>
          </form>
        )}

        {/* List of current documents */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {profile.documents.map((doc) => (
            <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 truncate">{doc.title}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                  doc.status === 'verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {doc.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 capitalize">{doc.type.replace('_', ' ')}</div>
              {doc.notes && <div className="text-[10px] text-slate-600 italic">Audit Note: {doc.notes}</div>}
            </div>
          ))}
        </div>

      </div>

    </div>
  );
};
