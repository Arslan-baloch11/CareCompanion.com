import React, { useState } from 'react';
import { Search, MapPin, Calendar, Heart, Shield, Award, CheckCircle2 } from 'lucide-react';
import { ServiceType } from '../types/index.ts';

interface HeroSectionProps {
  onSearch: (filters: { service?: ServiceType | 'all'; city?: string; day?: string }) => void;
  onOpenSafetyModal: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onSearch, onOpenSafetyModal }) => {
  const [selectedService, setSelectedService] = useState<ServiceType | 'all'>('all');
  const [cityInput, setCityInput] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<string>('all');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      service: selectedService,
      city: cityInput.trim(),
      day: selectedDay
    });
  };

  return (
    <section className="relative bg-white pt-8 pb-16 lg:pt-14 lg:pb-20 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Split Hero Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          
          {/* Left Column: Proposition and Search Form */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-100 px-3 py-1.5 rounded-md mb-6 w-fit">
              <Shield className="w-3.5 h-3.5 text-teal-600" />
              <span>International Non-Medical Homecare & Companion Network</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
              Dignified companionship and daily support for your aging loved ones.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Connect directly with verified, compassionate companions for elderly care, daily living assistance, meal preparation, safe mobility, and meaningful conversation.
            </p>

            {/* Functional Search Box */}
            <form 
              onSubmit={handleSearchSubmit}
              className="mt-8 p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                
                {/* Service Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Care Service
                  </label>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value as any)}
                    className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
                  >
                    <option value="all">All Care Services</option>
                    <option value="companionship">Companionship & Conversation</option>
                    <option value="senior_care">Senior & Elder Care</option>
                    <option value="daily_living_assistance">Daily Living Assistance</option>
                    <option value="meal_preparation">Meal Preparation & Diet</option>
                    <option value="errands_transport">Errands & Doctor Transport</option>
                    <option value="dementia_support">Dementia & Memory Support</option>
                    <option value="respite_care">Family Respite Care</option>
                  </select>
                </div>

                {/* Location / City */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location or City
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="e.g. Seattle, Bellevue..."
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Day of Week */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferred Day
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value)}
                      className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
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
                </div>

              </div>

              {/* Action row */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1 text-slate-700 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Background-Checked
                  </span>
                  <span>·</span>
                  <span>0% Booking Fee with Trial</span>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  Find Verified Caregivers
                </button>
              </div>
            </form>

          </div>

          {/* Right Column: High Fidelity Authentic Visual Asset */}
          <div className="lg:col-span-5 flex items-center">
            <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-md aspect-[4/3] lg:aspect-auto lg:h-full">
              <img
                src="/src/assets/images/hero_kindred_care_1792563354839.jpg"
                alt="Compassionate caregiver having tea and joyful conversation with an elderly lady in a warm living room"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              
              {/* Trust Badge Overlay */}
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center text-teal-800">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Triple-Tier Trust Verification</div>
                    <div className="text-[11px] text-slate-500">Government ID · Medical Credentials · Police Records</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenSafetyModal}
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline whitespace-nowrap shrink-0"
                >
                  Learn More
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Full-width 4-Column Proof & Metric Strip below Hero */}
        <div className="mt-14 pt-10 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-6 text-left">
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">100%</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Background Checked</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Criminal clearance verified on every companion</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-teal-700 tabular-nums">4.92 / 5.0</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Average Family Rating</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Calculated from verified completed visits</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 tabular-nums">30-Day</div>
            <div className="text-xs font-medium text-slate-600 mt-1">Free Family Trial</div>
            <div className="text-[11px] text-slate-400 mt-0.5">No platform fees, priority coordinator support</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-700 tabular-nums">6 Currencies</div>
            <div className="text-xs font-medium text-slate-600 mt-1">International Expansion</div>
            <div className="text-[11px] text-slate-400 mt-0.5">USD, GBP, EUR, CAD, AUD, SGD supported</div>
          </div>
        </div>

      </div>
    </section>
  );
};
