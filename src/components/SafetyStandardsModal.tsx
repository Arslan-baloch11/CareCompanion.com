import React from 'react';
import { X, ShieldCheck, Award, CheckCircle2, Lock, FileCheck } from 'lucide-react';

interface SafetyStandardsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SafetyStandardsModal: React.FC<SafetyStandardsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[85vh] overflow-y-auto">
        
        <div className="flex justify-between items-start border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>Trust & Accreditation Architecture</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              KindredCare International Safety Standards
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Inviting someone to care for or spend time with an elderly parent, recovering relative, or family member requires total peace of mind. Every companion on KindredCare passes our rigorous triple-tier audit before receiving approval to accept client requests.
        </p>

        {/* 3 Tiers */}
        <div className="space-y-4">
          
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Tier 1: Government Identity Cross-Referencing</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Caregiver passports or state Real-IDs are validated against federal registry records and biometric facial cross-checks. Unverified identities cannot create listings.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Award className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Tier 2: Medical Licensing & Qualification Audit</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              Registered Nurse (RN), Certified Nursing Assistant (CNA), and American Heart Association CPR credentials are authenticated directly with state health departments and licensing boards.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Tier 3: Comprehensive Multi-Jurisdictional Background Check</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pl-6">
              7-year criminal history review covering federal, state, and county registries, national sex offender databases, and motor vehicle records for transport safety.
            </p>
          </div>

        </div>

        {/* Safety Guarantee */}
        <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl text-xs space-y-1 text-teal-950">
          <div className="font-bold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-teal-700" />
            <span>Escrow Payment Protection & 24/7 Support</span>
          </div>
          <p className="leading-relaxed">
            Funds are never released directly to companions until the family confirms the session was successfully completed.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-6 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm"
          >
            Understood
          </button>
        </div>

      </div>
    </div>
  );
};
