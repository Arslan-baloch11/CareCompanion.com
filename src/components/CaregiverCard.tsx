import React, { useState } from 'react';
import { Star, ShieldCheck, Award, CheckCircle2, Heart, MapPin, MessageSquare } from 'lucide-react';
import { CaregiverProfile } from '../types/index.ts';
import { useCurrency } from '../context/CurrencyContext.tsx';

interface CaregiverCardProps {
  caregiver: CaregiverProfile;
  onSelect: (caregiver: CaregiverProfile) => void;
  onBook: (caregiver: CaregiverProfile) => void;
  onChat?: (caregiver: CaregiverProfile) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

export const CaregiverCard: React.FC<CaregiverCardProps> = ({
  caregiver,
  onSelect,
  onBook,
  onChat,
  isFavorite = false,
  onToggleFavorite
}) => {
  const { formatPrice } = useCurrency();
  const [imgFailed, setImgFailed] = useState(false);

  const serviceLabels: Record<string, string> = {
    companionship: 'Companionship',
    senior_care: 'Senior Care',
    daily_living_assistance: 'Daily Living',
    meal_preparation: 'Meal Prep',
    medication_reminders: 'Med Reminders',
    errands_transport: 'Errands & Transport',
    light_housekeeping: 'Light Housekeeping',
    dementia_support: 'Dementia Care',
    respite_care: 'Respite Care'
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:border-slate-300 hover:shadow-sm transition-all flex flex-col justify-between">
      <div>
        
        {/* Top Header: Avatar, Name, Rating, and Favorite */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              {!imgFailed && caregiver.avatarUrl ? (
                <img
                  src={caregiver.avatarUrl}
                  alt={caregiver.name}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shadow-xs"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-800 font-bold text-base">
                  {caregiver.name.charAt(0)}
                </div>
              )}
              {caregiver.backgroundCheckPassed && (
                <div 
                  className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-0.5 border-2 border-white"
                  title="Police Background Check Passed"
                >
                  <CheckCircle2 className="w-3 h-3" />
                </div>
              )}
            </div>

            <div>
              <h3 
                onClick={() => onSelect(caregiver)}
                className="font-bold text-slate-900 text-base hover:text-teal-700 cursor-pointer transition-colors"
              >
                {caregiver.name}
              </h3>
              <p className="text-xs text-slate-500 font-medium line-clamp-1">
                {caregiver.tagline}
              </p>
              
              {/* Star rating with review count - unboxed */}
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span className="font-semibold text-slate-900 font-mono tabular-nums">{caregiver.rating.toFixed(1)}</span>
                <span className="text-slate-400">({caregiver.reviewCount} reviews)</span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">{caregiver.completedBookingsCount} visits</span>
              </div>
            </div>
          </div>

          {onToggleFavorite && (
            <button
              onClick={() => onToggleFavorite(caregiver.id)}
              className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
              title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'text-rose-500 fill-rose-500' : ''}`} />
            </button>
          )}
        </div>

        {/* Bio Preview */}
        <p className="mt-3.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {caregiver.bio}
        </p>

        {/* Verified Badges Row */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
          {caregiver.identityVerified && (
            <span className="flex items-center gap-1 text-slate-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              ID Verified
            </span>
          )}
          {caregiver.qualificationVerified && (
            <span className="flex items-center gap-1 text-slate-700 font-medium">
              <Award className="w-3.5 h-3.5 text-teal-600" />
              Credentials Verified
            </span>
          )}
          {caregiver.backgroundCheckPassed && (
            <span className="flex items-center gap-1 text-slate-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Background Checked
            </span>
          )}
        </div>

        {/* Unboxed Metadata: Location, Languages, Experience */}
        <div className="mt-2.5 text-xs text-slate-500 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {caregiver.city}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{caregiver.yearsExperience} yrs experience</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{caregiver.languages.join(', ')}</span>
        </div>

        {/* Supported Care Services - Text tags */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
          {caregiver.services.slice(0, 3).map((srv) => (
            <span key={srv} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px]">
              {serviceLabels[srv] || srv}
            </span>
          ))}
          {caregiver.services.length > 3 && (
            <span className="text-slate-400 text-[11px]">+{caregiver.services.length - 3} more</span>
          )}
        </div>

      </div>

      {/* Footer: Hourly Rate & Action Buttons */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <div className="text-lg font-bold font-mono text-slate-900 tabular-nums">
            {formatPrice(caregiver.hourlyRate)}
            <span className="text-xs font-normal text-slate-500 font-sans">/hr</span>
          </div>
          <div className="text-[10px] text-slate-400">Available: {caregiver.availableDays.slice(0, 3).join(', ')}</div>
        </div>

        <div className="flex items-center gap-1.5">
          {onChat && (
            <button
              type="button"
              onClick={() => onChat(caregiver)}
              className="p-2 text-slate-600 hover:text-teal-800 bg-slate-100 hover:bg-teal-50 rounded-lg transition-colors shrink-0"
              title={`Message ${caregiver.name.split(' ')[0]}`}
              aria-label={`Message ${caregiver.name}`}
            >
              <MessageSquare className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelect(caregiver)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => onBook(caregiver)}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shadow-xs"
          >
            Book Visit
          </button>
        </div>
      </div>

    </div>
  );
};
