import React from 'react';
import { HeartHandshake, Shield, Globe } from 'lucide-react';
import { useCurrency, SUPPORTED_CURRENCIES } from '../context/CurrencyContext.tsx';

interface FooterProps {
  onNavigate: (view: any) => void;
  onOpenSafetyModal: () => void;
  onOpenMembershipModal: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onOpenSafetyModal,
  onOpenMembershipModal
}) => {
  const { currentCurrency, setCurrency } = useCurrency();

  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      
      {/* Non-Medical Notice Banner */}
      <div className="bg-slate-950 py-3 px-4 border-b border-slate-800/80 text-center text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <Shield className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          <span>
            KindredCare International connects families with companions for non-medical assistance and emotional companionship. In a medical emergency, immediately call local emergency services (911 / 999 / 112).
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 pb-10 border-b border-slate-800">
          
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2 text-white">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <span className="font-bold text-base tracking-tight">KindredCare International</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Connecting families across North America, the UK, Europe, and Asia-Pacific with verified, background-checked companions and dedicated daily living assistants.
            </p>
            <div className="flex items-center gap-2 pt-2 text-[11px] text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>International Service Network Active</span>
            </div>
          </div>

          {/* Directory Links */}
          <div className="space-y-2.5">
            <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">Explore Care</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('search')} className="hover:text-white transition-colors">
                  Find Companions
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('search')} className="hover:text-white transition-colors">
                  Elderly Daily Living
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('search')} className="hover:text-white transition-colors">
                  Dementia & Memory Support
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('search')} className="hover:text-white transition-colors">
                  Meal Preparation
                </button>
              </li>
            </ul>
          </div>

          {/* Trust & Safety */}
          <div className="space-y-2.5">
            <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">Trust & Operations</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={onOpenSafetyModal} className="hover:text-white transition-colors">
                  Safety Standards
                </button>
              </li>
              <li>
                <button onClick={onOpenMembershipModal} className="hover:text-white transition-colors">
                  Family 30-Day Free Trial
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('caregiver_dash')} className="hover:text-white transition-colors">
                  Become a Care Companion
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('admin_dash')} className="hover:text-white transition-colors">
                  Compliance & Audit
                </button>
              </li>
            </ul>
          </div>

          {/* Currency & Regions */}
          <div className="space-y-2.5">
            <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">International Currency</h4>
            <p className="text-[11px] text-slate-400">
              Pricing automatically converts to your local currency:
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUPPORTED_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setCurrency(c.code)}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-medium transition-colors ${
                    c.code === currentCurrency.code 
                      ? 'bg-teal-700 text-white font-bold' 
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {c.code} ({c.symbol})
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Quiet Bottom Legal Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} KindredCare International Inc. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <button onClick={onOpenSafetyModal} className="hover:text-slate-300">Privacy Notice</button>
            <span>·</span>
            <button onClick={onOpenSafetyModal} className="hover:text-slate-300">Terms of Service</button>
            <span>·</span>
            <button onClick={onOpenSafetyModal} className="hover:text-slate-300">Escrow Policy</button>
            <span>·</span>
            <button onClick={() => onNavigate('admin_dash')} className="hover:text-slate-300">Security Audit</button>
          </div>
        </div>

      </div>
    </footer>
  );
};
