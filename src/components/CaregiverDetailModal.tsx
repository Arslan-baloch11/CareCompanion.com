import React from 'react';
import { X, Star, ShieldCheck, Award, CheckCircle2, MapPin, Calendar, Clock, Globe, FileText } from 'lucide-react';
import { CaregiverProfile, Review } from '../types/index.ts';
import { useCurrency } from '../context/CurrencyContext.tsx';

interface CaregiverDetailModalProps {
  caregiver: CaregiverProfile | null;
  reviews: Review[];
  isOpen: boolean;
  onClose: () => void;
  onBook: (caregiver: CaregiverProfile) => void;
  onChat?: (caregiver: CaregiverProfile) => void;
}

export const CaregiverDetailModal: React.FC<CaregiverDetailModalProps> = ({
  caregiver,
  reviews,
  isOpen,
  onClose,
  onBook,
  onChat
}) => {
  const { formatPrice } = useCurrency();

  if (!isOpen || !caregiver) return null;

  const caregiverReviews = reviews.filter(r => r.caregiverId === caregiver.id);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const serviceLabels: Record<string, string> = {
    companionship: 'Companionship & Conversation',
    senior_care: 'Senior & Elder Care',
    daily_living_assistance: 'Daily Living Assistance',
    meal_preparation: 'Meal Preparation & Nutrition',
    medication_reminders: 'Medication Reminders',
    errands_transport: 'Errands & Appointment Transport',
    light_housekeeping: 'Light Housekeeping',
    dementia_support: 'Dementia & Memory Engagement',
    respite_care: 'Family Respite Relief'
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Professional Profile</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-teal-700 font-medium">KindredCare Verified</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-6">
          
          {/* Top Info */}
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <img
              src={caregiver.avatarUrl}
              alt={caregiver.name}
              className="w-24 h-24 rounded-2xl object-cover border border-slate-200 shadow-sm"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-bold text-slate-900">{caregiver.name}</h2>
                <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {formatPrice(caregiver.hourlyRate)}
                  <span className="text-xs font-normal text-slate-500 font-sans">/hour</span>
                </div>
              </div>

              <p className="text-sm font-medium text-teal-800 mt-0.5">{caregiver.tagline}</p>

              {/* Unboxed Metadata */}
              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {caregiver.city} ({caregiver.serviceRadiusKm} km service radius)
                </span>
                <span className="text-slate-300">·</span>
                <span>{caregiver.yearsExperience} years experience</span>
                <span className="text-slate-300">·</span>
                <span className="flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  {caregiver.languages.join(', ')}
                </span>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-2 mt-2.5 text-sm">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold text-slate-900 font-mono tabular-nums">{caregiver.rating.toFixed(2)}</span>
                </div>
                <span className="text-slate-400 text-xs">({caregiver.reviewCount} verified reviews)</span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-emerald-700 font-medium">{caregiver.completedBookingsCount} completed visits</span>
              </div>
            </div>
          </div>

          {/* Verification Badges Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className={`w-5 h-5 ${caregiver.identityVerified ? 'text-teal-600' : 'text-slate-300'}`} />
              <div>
                <div className="font-semibold text-slate-800">Identity Verified</div>
                <div className="text-[11px] text-slate-500">{caregiver.identityVerified ? 'Government ID confirmed' : 'Pending review'}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Award className={`w-5 h-5 ${caregiver.qualificationVerified ? 'text-teal-600' : 'text-slate-300'}`} />
              <div>
                <div className="font-semibold text-slate-800">Qualifications Checked</div>
                <div className="text-[11px] text-slate-500">{caregiver.qualificationVerified ? 'Credentials audited' : 'Pending review'}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className={`w-5 h-5 ${caregiver.backgroundCheckPassed ? 'text-emerald-600' : 'text-slate-300'}`} />
              <div>
                <div className="font-semibold text-slate-800">Background Checked</div>
                <div className="text-[11px] text-slate-500">{caregiver.backgroundCheckPassed ? 'Clean criminal record' : 'Pending review'}</div>
              </div>
            </div>
          </div>

          {/* Biography */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">About & Care Philosophy</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {caregiver.bio}
            </p>
          </div>

          {/* Care Services Offered */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2.5">Supported Services</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {caregiver.services.map((srv) => (
                <div key={srv} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100 text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                  <span>{serviceLabels[srv] || srv}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Availability */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2.5">Weekly Availability</h3>
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs">
              {daysOfWeek.map((day) => {
                const isAvail = caregiver.availableDays.includes(day);
                return (
                  <div
                    key={day}
                    className={`p-2 rounded-lg border ${
                      isAvail 
                        ? 'bg-teal-50 border-teal-200 text-teal-900 font-semibold' 
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="text-[11px] uppercase tracking-wider">{day.slice(0, 3)}</div>
                    <div className="text-[10px] mt-1">{isAvail ? 'Available' : 'Off'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verified Documents on File */}
          {caregiver.documents.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Verified Documents on File</h3>
              <div className="space-y-2">
                {caregiver.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span className="font-medium text-slate-800">{doc.title}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {doc.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verified Customer Reviews */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Verified Reviews ({caregiverReviews.length})
              </h3>
            </div>

            {caregiverReviews.length === 0 ? (
              <div className="text-xs text-slate-400 p-4 text-center bg-slate-50 rounded-lg">
                No reviews yet. Completed bookings are verified before reviews can be posted.
              </div>
            ) : (
              <div className="space-y-3">
                {caregiverReviews.map((rev) => (
                  <div key={rev.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{rev.customerName}</span>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{rev.comment}</p>
                    <div className="text-[10px] text-slate-400">
                      Verified visit · {new Date(rev.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Action Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Backed by KindredCare Safety Guarantee & 24/7 Support
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {onChat && (
              <button
                onClick={() => { onClose(); onChat(caregiver); }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Send Message
              </button>
            )}
            <button
              onClick={() => { onClose(); onBook(caregiver); }}
              className="flex-1 sm:flex-none px-6 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
              Schedule Visit with {caregiver.name.split(' ')[0]}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
