import React, { useState, useEffect } from 'react';
import { Search, Filter, ShieldCheck, MapPin, X, SlidersHorizontal } from 'lucide-react';
import { CaregiverProfile, ServiceType } from '../types/index.ts';
import { CaregiverCard } from './CaregiverCard.tsx';
import { useCurrency } from '../context/CurrencyContext.tsx';
import { safeParseJson } from '../lib/safeJson.ts';
import { apiUrl } from '../lib/api.ts';

interface CaregiverSearchDirectoryProps {
  initialService?: ServiceType | 'all';
  initialCity?: string;
  initialDay?: string;
  onSelectCaregiver: (caregiver: CaregiverProfile) => void;
  onBookCaregiver: (caregiver: CaregiverProfile) => void;
  onChatCaregiver?: (caregiver: CaregiverProfile) => void;
}

export const CaregiverSearchDirectory: React.FC<CaregiverSearchDirectoryProps> = ({
  initialService = 'all',
  initialCity = '',
  initialDay = 'all',
  onSelectCaregiver,
  onBookCaregiver,
  onChatCaregiver
}) => {
  const { formatPrice, convertFromUSD } = useCurrency();

  const [caregivers, setCaregivers] = useState<CaregiverProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [service, setService] = useState<string>(initialService);
  const [city, setCity] = useState<string>(initialCity);
  const [maxHourlyRate, setMaxHourlyRate] = useState<number>(60);
  const [language, setLanguage] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [day, setDay] = useState<string>(initialDay);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('kindred_favs') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setService(initialService);
    setCity(initialCity);
    setDay(initialDay);
  }, [initialService, initialCity, initialDay]);

  const fetchCaregivers = async () => {
    setIsLoading(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (service && service !== 'all') params.append('service', service);
      if (city && city !== 'all') params.append('city', city);
      if (language && language !== 'all') params.append('language', language);
      if (verifiedOnly) params.append('verifiedOnly', 'true');
      if (day && day !== 'all') params.append('day', day);

      const res = await fetch(apiUrl(`/api/caregivers?${params.toString()}`));
      const data = await safeParseJson<any>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Could not load caregivers.');
      }
      if (data.success) {
        const filtered = data.caregivers.filter((c: CaregiverProfile) => c.hourlyRate <= maxHourlyRate);
        setCaregivers(filtered);
      }
    } catch (e: any) {
      setSearchError(e?.message || 'Unable to load caregivers right now.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCaregivers();
    }, 150);
    return () => clearTimeout(timer);
  }, [searchTerm, service, city, language, verifiedOnly, day, maxHourlyRate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCaregivers();
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id];
      localStorage.setItem('kindred_favs', JSON.stringify(next));
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setService('all');
    setCity('');
    setMaxHourlyRate(60);
    setLanguage('all');
    setVerifiedOnly(false);
    setDay('all');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Care Directory</span>
          <span>·</span>
          <span>Verified Companion Registry</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Find Background-Checked Companions
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Review verified credentials, hourly rates, availability, and authentic reviews.
        </p>
      </div>

      {/* Filter Control Bar */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
        
        {/* Search Input Row */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by companion name, specialty, bio keyword, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors shadow-xs shrink-0"
          >
            Search
          </button>
        </form>

        {/* Detailed Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 text-xs">
          
          {/* Service */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Service Type</label>
            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">All Services</option>
              <option value="companionship">Companionship</option>
              <option value="senior_care">Senior & Elder Care</option>
              <option value="daily_living_assistance">Daily Living Assistance</option>
              <option value="meal_preparation">Meal Preparation</option>
              <option value="errands_transport">Errands & Transport</option>
              <option value="dementia_support">Dementia Support</option>
              <option value="respite_care">Respite Relief</option>
            </select>
          </div>

          {/* City / Location */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">City or Region</label>
            <input
              type="text"
              placeholder="Seattle, London, Toronto..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Language */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">All Languages</option>
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="Urdu">Urdu</option>
              <option value="Hindi">Hindi</option>
              <option value="French">French</option>
              <option value="Mandarin">Mandarin</option>
              <option value="Japanese">Japanese</option>
              <option value="Italian">Italian</option>
            </select>
          </div>

          {/* Day of Week */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Day Needed</label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-800 focus:ring-2 focus:ring-teal-600"
            >
              <option value="all">Any Day</option>
              <option value="Monday">Monday</option>
              <option value="Tuesday">Tuesday</option>
              <option value="Wednesday">Wednesday</option>
              <option value="Thursday">Thursday</option>
              <option value="Friday">Friday</option>
              <option value="Saturday">Saturday</option>
              <option value="Sunday">Sunday</option>
            </select>
          </div>

          {/* Max Rate Slider */}
          <div>
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>Max Rate</span>
              <span className="font-mono text-teal-800 tabular-nums">{formatPrice(maxHourlyRate)}/hr</span>
            </div>
            <input
              type="range"
              min={20}
              max={60}
              step={2}
              value={maxHourlyRate}
              onChange={(e) => setMaxHourlyRate(Number(e.target.value))}
              className="w-full accent-teal-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer mt-2"
            />
          </div>

          {/* Verified Only Toggle */}
          <div className="flex items-center justify-between sm:justify-start gap-3 sm:pt-5">
            <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-semibold select-none">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                Verified Only
              </span>
            </label>

            {(service !== 'all' || city || language !== 'all' || day !== 'all' || maxHourlyRate !== 60 || verifiedOnly) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-slate-400 hover:text-slate-600 underline text-[11px]"
              >
                Reset
              </button>
            )}
          </div>

        </div>

      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div>
          Showing <strong className="text-slate-800">{caregivers.length}</strong> available companion profiles
        </div>
      </div>

      {/* Grid of Caregiver Cards */}
      {searchError ? (
        <div className="p-8 text-center bg-rose-50 rounded-2xl border border-rose-200 space-y-3">
          <h3 className="text-base font-bold text-rose-900">Unable to load companions</h3>
          <p className="text-xs text-rose-700 max-w-md mx-auto">{searchError}</p>
          <button
            type="button"
            onClick={fetchCaregivers}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors"
          >
            Retry Search
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-xl" />
          ))}
        </div>
      ) : caregivers.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <SlidersHorizontal className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No companions match your active filters</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try broadening your search radius, selecting 'Any Day', or adjusting the hourly rate filter.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {caregivers.map((cg) => (
            <CaregiverCard
              key={cg.id}
              caregiver={cg}
              onSelect={onSelectCaregiver}
              onBook={onBookCaregiver}
              onChat={onChatCaregiver}
              isFavorite={favorites.includes(cg.id)}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}

    </div>
  );
};
