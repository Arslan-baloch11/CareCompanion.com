import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  MessageSquare, 
  FileText, 
  Star, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Download, 
  ShieldCheck,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { Booking, CaregiverProfile, Review } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface CustomerDashboardProps {
  onOpenChatWithCaregiver: (caregiverUserId: string, caregiverName: string) => void;
  onOpenReviewModal: (booking: Booking) => void;
  onOpenDisputeModal: (booking: Booking) => void;
  onBookAgain: (caregiver: CaregiverProfile) => void;
  onFindCaregivers: () => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  onOpenChatWithCaregiver,
  onOpenReviewModal,
  onOpenDisputeModal,
  onBookAgain,
  onFindCaregivers
}) => {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'all'>('active');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] = useState<Booking | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [cancellationReason, setCancellationReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  const fetchBookings = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const res = await fetch(apiUrl(`/api/bookings?userId=${user.id}&role=customer`), { headers: getAuthHeaders() });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setBookings(data.bookings);
      }

      const revRes = await fetch(apiUrl('/api/reviews'));
      const revData = await safeParseJson<any>(revRes);
      if (revData.success) {
        setReviews(revData.reviews);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const handleCancelBooking = (booking: Booking) => {
    setCancellingBooking(booking);
    setCancellationReason('');
  };

  const handleConfirmCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingBooking) return;
    setIsCancelling(true);

    try {
      const res = await fetch(apiUrl(`/api/bookings/${cancellingBooking.id}/status`), {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          status: 'cancelled',
          cancellationReason: cancellationReason.trim() || 'Cancelled by customer'
        })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setCancellingBooking(null);
        setCancellationReason('');
        fetchBookings();
      }
    } catch (err) {
      console.error('Cancel booking error:', err);
    } finally {
      setIsCancelling(false);
    }
  };

  const filteredBookings = bookings.filter(b => {
    if (activeTab === 'active') return ['pending', 'accepted', 'in_progress'].includes(b.status);
    if (activeTab === 'completed') return b.status === 'completed';
    return true;
  });

  const statusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'accepted':
        return <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md">Confirmed</span>;
      case 'in_progress':
        return <span className="text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-md animate-pulse">In Progress</span>;
      case 'completed':
        return <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">Completed</span>;
      case 'pending':
        return <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">Pending Acceptance</span>;
      case 'cancelled':
        return <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-md">Cancelled</span>;
      default:
        return <span className="text-[11px] text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md capitalize">{status}</span>;
    }
  };

  const hasReviewed = (bookingId: string) => {
    return reviews.some(r => r.bookingId === bookingId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Title & Customer Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Customer Portal</span>
            <span>·</span>
            <span>Family Care Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Welcome back, {user?.name || 'Claire'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage scheduled companion visits, communicate with caregivers, and access payment invoices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onFindCaregivers}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4" />
            Book New Visit
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-px">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'active'
              ? 'border-teal-600 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Upcoming & Active Visits ({bookings.filter(b => ['pending', 'accepted', 'in_progress'].includes(b.status)).length})
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'completed'
              ? 'border-teal-600 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Past & Completed Visits ({bookings.filter(b => b.status === 'completed').length})
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === 'all'
              ? 'border-teal-600 text-teal-800'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          All Records ({bookings.length})
        </button>
      </div>

      {/* Bookings List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="h-32 bg-slate-100 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No {activeTab} visits found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Ready to arrange compassionate assistance or companionship for your family?
          </p>
          <button
            onClick={onFindCaregivers}
            className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-sm"
          >
            Find a Verified Caregiver
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white rounded-xl border border-slate-200 p-5 hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              {/* Caregiver and Schedule info */}
              <div className="flex items-start gap-4">
                <img
                  src={booking.caregiverAvatar}
                  alt={booking.caregiverName}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">{booking.caregiverName}</span>
                    {statusBadge(booking.status)}
                    <span className="text-xs font-mono text-slate-400">({booking.bookingCode})</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="flex items-center gap-1 font-semibold text-slate-900">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {booking.date}
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {booking.startTime} ({booking.durationHours} hours)
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {booking.city}
                    </span>
                  </div>

                  <div className="text-xs text-slate-500">
                    Recipient: <strong className="text-slate-800">{booking.recipientName}</strong>
                    {booking.recipientNeedsNotes && (
                      <span className="text-slate-500 ml-1.5 italic">"{booking.recipientNeedsNotes.slice(0, 80)}..."</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Financials & Actions */}
              <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="text-left md:text-right">
                  <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    {formatPrice(booking.total)}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium capitalize">
                    Payment {booking.paymentStatus}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Chat */}
                  <button
                    onClick={() => onOpenChatWithCaregiver(booking.caregiverId, booking.caregiverName)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                    title="Message companion"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                    <span>Chat</span>
                  </button>

                  {/* Invoice Receipt */}
                  <button
                    onClick={() => setSelectedBookingForReceipt(booking)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                    title="View itemized invoice"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    <span>Receipt</span>
                  </button>

                  {/* Review (if completed) */}
                  {booking.status === 'completed' && !hasReviewed(booking.id) && (
                    <button
                      onClick={() => onOpenReviewModal(booking)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Star className="w-3.5 h-3.5 fill-white" />
                      <span>Review</span>
                    </button>
                  )}

                  {/* Cancel (if pending or accepted) */}
                  {['pending', 'accepted'].includes(booking.status) && (
                    <button
                      onClick={() => handleCancelBooking(booking)}
                      className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                  )}

                  {/* Dispute inquiry */}
                  <button
                    onClick={() => onOpenDisputeModal(booking)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                    title="File dispute or report concern"
                  >
                    <AlertTriangle className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Invoice Modal Preview */}
      {selectedBookingForReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">KindredCare International Receipt</h3>
                <div className="text-xs text-slate-400 font-mono">Invoice #{selectedBookingForReceipt.bookingCode}</div>
              </div>
              <button
                onClick={() => setSelectedBookingForReceipt(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-2 text-slate-600">
              <div className="flex justify-between">
                <span>Date of Service:</span>
                <strong className="text-slate-800">{selectedBookingForReceipt.date} at {selectedBookingForReceipt.startTime}</strong>
              </div>
              <div className="flex justify-between">
                <span>Caregiver / Companion:</span>
                <strong className="text-slate-800">{selectedBookingForReceipt.caregiverName}</strong>
              </div>
              <div className="flex justify-between">
                <span>Recipient:</span>
                <strong className="text-slate-800">{selectedBookingForReceipt.recipientName}</strong>
              </div>
              <div className="flex justify-between">
                <span>Service Address:</span>
                <span className="text-slate-800">{selectedBookingForReceipt.address}, {selectedBookingForReceipt.city}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
              <div className="flex justify-between">
                <span>{selectedBookingForReceipt.durationHours} hrs × {formatPrice(selectedBookingForReceipt.hourlyRate)}/hr:</span>
                <span className="font-mono tabular-nums">{formatPrice(selectedBookingForReceipt.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Booking Fee (15%):</span>
                <span className="font-mono tabular-nums">{formatPrice(selectedBookingForReceipt.platformFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200 text-sm">
                <span>Total Paid:</span>
                <span className="font-mono text-teal-800">{formatPrice(selectedBookingForReceipt.total)}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 text-center">
              Paid via Visa •••• 4242 · Tax invoice eligible for dependent care reimbursement accounts.
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
              <button
                onClick={() => setSelectedBookingForReceipt(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleConfirmCancellation} className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Cancel Visit ({cancellingBooking.bookingCode})</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  With {cancellingBooking.caregiverName} on {cancellingBooking.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason for Cancellation</label>
              <textarea
                rows={3}
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Optional note for your caregiver..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900"
              >
                Keep Visit
              </button>
              <button
                type="submit"
                disabled={isCancelling}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 rounded-lg"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
