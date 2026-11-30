import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, User, AlertCircle, Sparkles, Check, ChevronRight } from 'lucide-react';
import { CaregiverProfile, ServiceType } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface BookingModalProps {
  caregiver: CaregiverProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onProceedToPayment: (bookingDraft: any) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  caregiver,
  isOpen,
  onClose,
  onProceedToPayment
}) => {
  const { user, openAuthModal } = useAuth();
  const { formatPrice, convertFromUSD } = useCurrency();

  // Booking Form State
  const [serviceType, setServiceType] = useState<ServiceType>('companionship');
  const [date, setDate] = useState<string>(() => {
    // Tomorrow as default
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [startTime, setStartTime] = useState<string>('10:00');
  const [durationHours, setDurationHours] = useState<number>(3);
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'weekly' | 'biweekly'>('weekly');

  const [address, setAddress] = useState<string>('428 Highland Park Avenue, Apt 4B');
  const [city, setCity] = useState<string>(caregiver?.city || 'Seattle, WA');
  const [recipientName, setRecipientName] = useState<string>('Eleanor Kensington (Mother, 82)');
  const [recipientNeedsNotes, setRecipientNeedsNotes] = useState<string>(
    'Companionship, gentle mobility assistance walking in the garden, and reminder for noon medication.'
  );
  const [emergencyContact, setEmergencyContact] = useState<string>('+1 (555) 438-9921');

  const [hasFreeTrialPerk, setHasFreeTrialPerk] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (caregiver?.city) {
      setCity(caregiver.city);
    }
    setFormError(null);
  }, [caregiver, isOpen]);

  useEffect(() => {
    if (!isOpen || !user) {
      setHasFreeTrialPerk(false);
      return;
    }
    fetch(apiUrl(`/api/subscriptions/${user.id}`), { headers: getAuthHeaders() })
      .then((res) => safeParseJson<any>(res))
      .then((data) => {
        if (data.success && data.subscription && ['active', 'trialing'].includes(data.subscription.status)) {
          setHasFreeTrialPerk(true);
        } else {
          setHasFreeTrialPerk(false);
        }
      })
      .catch(() => setHasFreeTrialPerk(false));
  }, [isOpen, user]);

  if (!isOpen || !caregiver) return null;

  // Price math
  const hourlyRate = caregiver.hourlyRate;
  const subtotal = hourlyRate * durationHours;
  const platformFee = hasFreeTrialPerk ? 0 : Number((subtotal * 0.15).toFixed(2));
  const total = Number((subtotal + platformFee).toFixed(2));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      openAuthModal('login');
      return;
    }

    if (!date || !startTime || !address || !recipientName) {
      setFormError('Please fill out all required fields.');
      return;
    }

    const bookingDraft = {
      customerId: user.id,
      caregiverId: caregiver.id,
      serviceType,
      date,
      startTime,
      durationHours,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
      address,
      city,
      recipientName,
      recipientNeedsNotes,
      emergencyContact,
      hourlyRate,
      subtotal,
      platformFee,
      total,
      currency: 'USD',
      caregiver
    };

    onProceedToPayment(bookingDraft);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <img
              src={caregiver.avatarUrl}
              alt={caregiver.name}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <h2 className="text-base font-bold text-slate-900">Book Care Session</h2>
              <div className="text-xs text-slate-500">with {caregiver.name}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-5 text-xs sm:text-sm">
          
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Service Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Care Service
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as ServiceType)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            >
              <option value="companionship">Companionship & Conversation</option>
              <option value="senior_care">Senior & Elder Care</option>
              <option value="daily_living_assistance">Daily Living Assistance</option>
              <option value="meal_preparation">Meal Preparation & Diet</option>
              <option value="medication_reminders">Medication Reminders</option>
              <option value="errands_transport">Errands & Doctor Transport</option>
              <option value="dementia_support">Dementia & Memory Support</option>
              <option value="respite_care">Family Respite Care</option>
            </select>
          </div>

          {/* Schedule: Date, Start Time, Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date of Visit
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Duration (Hours)
              </label>
              <select
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
              >
                <option value={2}>2 Hours</option>
                <option value={3}>3 Hours (Recommended)</option>
                <option value={4}>4 Hours (Half Day)</option>
                <option value={6}>6 Hours</option>
                <option value={8}>8 Hours (Full Day)</option>
              </select>
            </div>
          </div>

          {/* Recurring Option */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-900">Make this a recurring visit</span>
                <p className="text-[11px] text-slate-500">Same companion visits regularly on this schedule</p>
              </div>
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>

            {isRecurring && (
              <div className="pt-2 border-t border-slate-200 flex items-center gap-3">
                <span className="text-xs text-slate-600">Frequency:</span>
                <label className="flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="radio"
                    name="freq"
                    checked={recurringFrequency === 'weekly'}
                    onChange={() => setRecurringFrequency('weekly')}
                  />
                  Weekly
                </label>
                <label className="flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="radio"
                    name="freq"
                    checked={recurringFrequency === 'biweekly'}
                    onChange={() => setRecurringFrequency('biweekly')}
                  />
                  Bi-Weekly
                </label>
              </div>
            )}
          </div>

          {/* Location & Recipient Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Care Recipient & Location
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recipient Full Name & Age
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Eleanor Kensington (Mother, 82)"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visit Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street Address, Apt / Suite"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Emergency Contact Phone
                </label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Specific Care Needs & Instructions
              </label>
              <textarea
                rows={2}
                value={recipientNeedsNotes}
                onChange={(e) => setRecipientNeedsNotes(e.target.value)}
                placeholder="e.g. Likes tea at 11 AM, needs assistance standing from armchair, prefers reading historical novels..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-xs focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {/* Pricing Summary */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>{durationHours} hours × {formatPrice(hourlyRate)}/hr:</span>
              <span className="font-mono tabular-nums">{formatPrice(subtotal)}</span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span>Platform Booking Fee (15%):</span>
                {hasFreeTrialPerk && (
                  <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-1.5 py-0.2 rounded">
                    WAIVED (Trial Perk)
                  </span>
                )}
              </span>
              <span className="font-mono tabular-nums">
                {hasFreeTrialPerk ? '$0.00' : formatPrice(platformFee)}
              </span>
            </div>

            {hasFreeTrialPerk && (
              <div className="flex items-center gap-1.5 text-[11px] text-teal-700">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Family Guardian Free Trial Active (Saved {formatPrice(subtotal * 0.15)})</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-bold text-slate-900 text-sm">
              <span>Total Payable:</span>
              <span className="font-mono tabular-nums text-base text-teal-800">{formatPrice(total)}</span>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors shadow-sm flex items-center gap-1.5"
            >
              <span>Continue to Payment</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
