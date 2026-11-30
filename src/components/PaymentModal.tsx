import React, { useState, useEffect } from 'react';
import { X, CreditCard, Lock, CheckCircle2, AlertCircle, FileText, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { Booking } from '../types/index.ts';
import { safeParseJson, getAuthHeaders } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface PaymentModalProps {
  bookingDraft: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  bookingDraft,
  isOpen,
  onClose,
  onSuccess
}) => {
  const { formatPrice } = useCurrency();

  const [cardNumber, setCardNumber] = useState<string>('4242 •••• •••• 4242');
  const [rawCardNumber, setRawCardNumber] = useState<string>('4242424242424242');
  const [expiry, setExpiry] = useState<string>('12/28');
  const [cvc, setCvc] = useState<string>('342');
  const [nameOnCard, setNameOnCard] = useState<string>('Claire Kensington');
  const [postalCode, setPostalCode] = useState<string>('98101');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmedBooking(null);
      setErrorMessage(null);
      setIsProcessing(false);
    }
  }, [isOpen, bookingDraft]);

  if (!isOpen || !bookingDraft) return null;

  const handleAutofillDemoCard = () => {
    setRawCardNumber('4242424242424242');
    setCardNumber('4242 4242 4242 4242');
    setExpiry('12/28');
    setCvc('342');
    setNameOnCard('Claire Kensington');
    setPostalCode('98101');
  };

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsProcessing(true);

    try {
      // 1. Create booking on server first with conflict validation
      const bookingRes = await fetch(apiUrl('/api/bookings'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(bookingDraft)
      });

      const bookingData = await safeParseJson<any>(bookingRes);
      if (!bookingRes.ok) {
        throw new Error(bookingData.error || 'Booking creation failed.');
      }

      const createdBooking = bookingData.booking;

      // 2. Process payment checkout
      const payRes = await fetch(apiUrl('/api/payments/checkout'), {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          bookingId: createdBooking.id,
          cardNumber: rawCardNumber,
          cardExpiry: expiry,
          cardCvc: cvc,
          paymentMethod: 'Visa'
        })
      });

      const payData = await safeParseJson<any>(payRes);
      if (!payRes.ok) {
        throw new Error(payData.error || 'Payment gateway validation error.');
      }

      setConfirmedBooking(payData.booking);

      // Trigger celebratory confetti
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });

      onSuccess(payData.booking);
    } catch (err: any) {
      setErrorMessage(err.message || 'Payment processing failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">Encrypted Checkout</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedBooking ? (
          /* Confirmation Success Screen */
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-bold text-slate-900">Booking Confirmed!</h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto">
              Your visit with <strong>{confirmedBooking.caregiverName}</strong> has been secured and paid.
            </p>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Reference:</span>
                <span className="font-mono font-bold text-slate-900">{confirmedBooking.bookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Scheduled Date:</span>
                <span className="font-semibold text-slate-900">{confirmedBooking.date} at {confirmedBooking.startTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Recipient:</span>
                <span className="text-slate-900">{confirmedBooking.recipientName}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                <span className="text-slate-800">Total Charged:</span>
                <span className="font-mono text-teal-800">{formatPrice(confirmedBooking.total)}</span>
              </div>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={onClose}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
              >
                Go to My Bookings
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleProcessPayment} className="p-6 space-y-5 text-xs">
            
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Order Recap */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">{bookingDraft.caregiver?.name}</div>
                <div className="text-[11px] text-slate-500">
                  {bookingDraft.date} · {bookingDraft.startTime} ({bookingDraft.durationHours} hrs)
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold font-mono text-teal-800 tabular-nums">
                  {formatPrice(bookingDraft.total)}
                </div>
                <div className="text-[10px] text-slate-400">All fees included</div>
              </div>
            </div>

            {/* Test Card Quick Fill */}
            <div className="flex items-center justify-between bg-teal-50/60 border border-teal-200/80 p-2.5 rounded-lg">
              <div className="text-[11px] text-teal-900">
                <strong>Test Mode:</strong> Use international sandbox card
              </div>
              <button
                type="button"
                onClick={handleAutofillDemoCard}
                className="text-[11px] font-bold text-teal-700 hover:text-teal-900 underline whitespace-nowrap"
              >
                Autofill Demo Card
              </button>
            </div>

            {/* Payment Inputs */}
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Name on Card
                </label>
                <input
                  type="text"
                  value={nameOnCard}
                  onChange={(e) => setNameOnCard(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Card Number
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => {
                      setCardNumber(e.target.value);
                      setRawCardNumber(e.target.value.replace(/\s+/g, ''));
                    }}
                    placeholder="4242 4242 4242 4242"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-slate-800 font-mono focus:ring-2 focus:ring-teal-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Expires</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-mono text-center focus:ring-2 focus:ring-teal-600"
                    required
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">CVC / CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    placeholder="123"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-mono text-center focus:ring-2 focus:ring-teal-600"
                    required
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="ZIP"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-center focus:ring-2 focus:ring-teal-600"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Policy & Security Disclaimer */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500 space-y-1">
              <div className="font-semibold text-slate-700 flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-400" />
                PCI-DSS Level 1 Encrypted Transaction
              </div>
              <p>
                Funds are held in escrow and released to your companion only after the session has been safely delivered. Full refund available if cancelled at least 24 hours in advance.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="px-6 py-2.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 rounded-lg transition-colors shadow-sm flex items-center gap-2"
              >
                {isProcessing ? (
                  <span>Authorizing Payment...</span>
                ) : (
                  <span>Pay {formatPrice(bookingDraft.total)}</span>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
