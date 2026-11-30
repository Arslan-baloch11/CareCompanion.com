import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, ShieldCheck, HeartHandshake, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { Subscription } from '../types/index.ts';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({ isOpen, onClose }) => {
  const { user, openAuthModal } = useAuth();
  const { formatPrice } = useCurrency();

  const [currentSub, setCurrentSub] = useState<Subscription | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchSub = async () => {
    if (!user) return;
    try {
      const res = await fetch(apiUrl(`/api/subscriptions/${user.id}`), { headers: getAuthHeaders() });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setCurrentSub(data.subscription);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSub();
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleActivateTrial = async () => {
    if (!user) {
      onClose();
      openAuthModal('login');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/subscriptions/subscribe'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: user.id })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setCurrentSub(data.subscription);
        setSuccessMessage('Your 30-Day Free Family Trial has been activated!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelSub = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/subscriptions/cancel'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: user.id })
      });
      const data = await safeParseJson<any>(res);
      if (data.success) {
        setCurrentSub(data.subscription);
        setSuccessMessage('Subscription has been cancelled.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const trialEndDate = new Date(Date.now() + 30 * 86400000).toLocaleDateString();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        
        <div className="flex justify-between items-start border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Family Guardian Membership</h2>
              <p className="text-xs text-slate-500">First Month 100% Free · Cancel Anytime</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {successMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs">
            {successMessage}
          </div>
        )}

        {/* Benefits List */}
        <div className="space-y-3 text-xs text-slate-700">
          <div className="flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <strong className="text-slate-900">0% Platform Booking Fees</strong>
              <p className="text-slate-500">Save the standard 15% booking surcharge on every companion session.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <strong className="text-slate-900">Priority Caregiver Matching</strong>
              <p className="text-slate-500">Dedicated family care coordinator assists in selecting top-rated companions.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <div>
              <strong className="text-slate-900">Flexible Rescheduling & Escrow Guarantee</strong>
              <p className="text-slate-500">Free cancellation up to 12 hours before visit and instant credit refunds.</p>
            </div>
          </div>
        </div>

        {/* Pricing Terms */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
          <div className="flex justify-between font-bold text-slate-900">
            <span>First 30 Days:</span>
            <span className="text-emerald-700 font-mono">Free ($0.00)</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Renewal Price Thereafter:</span>
            <span className="font-mono">{formatPrice(24)} / month</span>
          </div>
          <div className="flex justify-between text-slate-500 text-[11px] pt-2 border-t border-slate-200">
            <span>Trial End Date:</span>
            <span>{trialEndDate}</span>
          </div>
          <p className="text-[10px] text-slate-400 pt-1">
            We will email you a reminder 3 days before renewal. Cancel anytime from your account settings with zero penalties.
          </p>
        </div>

        {/* Action Button */}
        <div>
          {currentSub && ['active', 'trialing'].includes(currentSub.status) ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs text-center font-semibold">
                ✓ You have an active {currentSub.status === 'trialing' ? '30-Day Free Trial' : 'Membership'}
              </div>
              <button
                onClick={handleCancelSub}
                disabled={isLoading}
                className="w-full py-2 text-xs text-rose-600 hover:text-rose-800 font-medium"
              >
                Cancel Membership
              </button>
            </div>
          ) : (
            <button
              onClick={handleActivateTrial}
              disabled={isLoading}
              className="w-full py-3 px-4 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isLoading ? 'Activating...' : 'Activate 30-Day Free Trial'}</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
