import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Booking } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { getAuthHeaders, safeParseJson } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface DisputeModalProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export const DisputeModal: React.FC<DisputeModalProps> = ({
  booking,
  isOpen,
  onClose,
  onSubmitted
}) => {
  const { user } = useAuth();
  const [reason, setReason] = useState<string>('Schedule or timing issue');
  const [description, setDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  if (!isOpen || !booking || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/disputes'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          bookingId: booking.id,
          reason,
          description: description.trim()
        })
      });
      await safeParseJson(res);
      if (res.ok) {
        setIsSuccess(true);
        setTimeout(() => {
          setIsSuccess(false);
          onSubmitted();
          onClose();
        }, 2000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
        
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-bold text-slate-900 text-base">File a Concern or Dispute</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="font-bold text-slate-900 text-sm">Dispute Ticket Created</h4>
            <p className="text-xs text-slate-500">
              Our KindredCare Safety and Mediation team has received your inquiry for booking {booking.bookingCode} and will respond within 24 hours.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason for Concern</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              >
                <option value="Schedule or timing issue">Schedule or timing issue</option>
                <option value="Care quality concern">Care quality concern</option>
                <option value="Billing or invoice discrepancy">Billing or invoice discrepancy</option>
                <option value="Cancellation credit request">Cancellation credit request</option>
                <option value="Safety standard inquiry">Safety standard inquiry</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Detailed Description
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what occurred, what resolution you are requesting, and any additional details..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:bg-slate-300 rounded-lg"
              >
                {isSubmitting ? 'Submitting...' : 'Submit to Mediation'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
