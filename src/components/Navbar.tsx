import React, { useState } from 'react';
import { 
  ShieldCheck, 
  MessageSquare, 
  Globe, 
  User as UserIcon, 
  LogOut, 
  ChevronDown, 
  Menu, 
  X,
  Sparkles,
  Calendar,
  Layers,
  HeartHandshake
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCurrency, SUPPORTED_CURRENCIES } from '../context/CurrencyContext.tsx';
import { UserRole } from '../types/index.ts';

interface NavbarProps {
  currentView: 'home' | 'search' | 'customer_dash' | 'caregiver_dash' | 'admin_dash' | 'safety' | 'membership';
  setCurrentView: (view: 'home' | 'search' | 'customer_dash' | 'caregiver_dash' | 'admin_dash' | 'safety' | 'membership') => void;
  unreadCount?: number;
  onOpenChat?: () => void;
  onOpenSafetyModal: () => void;
  onOpenMembershipModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  unreadCount = 0,
  onOpenChat,
  onOpenSafetyModal,
  onOpenMembershipModal
}) => {
  const { user, logout, openAuthModal, switchDemoRole } = useAuth();
  const { currentCurrency, setCurrency } = useCurrency();
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Role Demonstration Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white tracking-wide uppercase text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded">Platform Mode</span>
            <span>Current Role: <strong className="text-white capitalize">{user?.role || 'Guest'}</strong></span>
            {user && <span className="hidden sm:inline text-slate-400">({user.name})</span>}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 hidden md:inline">Switch Role:</span>
            <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded">
              <button
                onClick={() => { switchDemoRole('customer'); setCurrentView('customer_dash'); }}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  user?.role === 'customer' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                Customer
              </button>
              <button
                onClick={() => { switchDemoRole('caregiver'); setCurrentView('caregiver_dash'); }}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  user?.role === 'caregiver' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                Caregiver
              </button>
              <button
                onClick={() => { switchDemoRole('admin'); setCurrentView('admin_dash'); }}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  user?.role === 'admin' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation: Strict Top Bar Contract (Zone 1: Brand, Zone 2: Links, Zone 3: Action) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-18">
          
          {/* Zone 1: Brand Wordmark */}
          <button 
            onClick={() => setCurrentView('home')} 
            className="flex items-center gap-2.5 text-left focus:outline-none shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-teal-400 shadow-sm">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 block leading-tight">
                Kindred<span className="text-teal-600">Care</span>
              </span>
              <span className="text-[11px] font-medium text-slate-500 tracking-wider uppercase block">
                International
              </span>
            </div>
          </button>

          {/* Zone 2: Single-line Text Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              onClick={() => setCurrentView('search')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'search' ? 'text-teal-600 font-semibold' : ''
              }`}
            >
              Find Caregivers
            </button>
            <button
              onClick={() => onOpenSafetyModal()}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Safety Standards
            </button>
            <button
              onClick={() => onOpenMembershipModal()}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              Family Trial
            </button>

            {user?.role === 'customer' && (
              <button
                onClick={() => setCurrentView('customer_dash')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'customer_dash' ? 'text-teal-600 font-semibold' : ''
                }`}
              >
                My Bookings
              </button>
            )}

            {user?.role === 'caregiver' && (
              <button
                onClick={() => setCurrentView('caregiver_dash')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'caregiver_dash' ? 'text-teal-600 font-semibold' : ''
                }`}
              >
                Caregiver Console
              </button>
            )}

            {user?.role === 'admin' && (
              <button
                onClick={() => setCurrentView('admin_dash')}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'admin_dash' ? 'text-amber-600 font-semibold' : ''
                }`}
              >
                Admin Control
              </button>
            )}
          </nav>

          {/* Zone 3: Primary Action & Controls */}
          <div className="flex items-center gap-3 shrink-0">
            
            {/* Currency Selector */}
            <div className="relative">
              <button
                onClick={() => setIsCurrencyDropdownOpen(!isCurrencyDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                title="Change display currency"
              >
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-mono">{currentCurrency.code}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {isCurrencyDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50">
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Select Currency
                  </div>
                  {SUPPORTED_CURRENCIES.map(curr => (
                    <button
                      key={curr.code}
                      onClick={() => {
                        setCurrency(curr.code);
                        setIsCurrencyDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                        curr.code === currentCurrency.code ? 'font-semibold text-teal-600 bg-teal-50/50' : 'text-slate-700'
                      }`}
                    >
                      <span>{curr.name}</span>
                      <span className="font-mono text-slate-500">{curr.symbol}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chat Trigger */}
            {user && onOpenChat && (
              <button
                onClick={onOpenChat}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                title="Messages"
              >
                <MessageSquare className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-teal-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* User Account / Auth Trigger */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 pl-2 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <img
                    src={user.avatarUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=128'}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200"
                  />
                  <span className="text-xs font-medium text-slate-800 hidden sm:inline max-w-[120px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {isUserDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <div className="text-xs font-semibold text-slate-900 truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      <div className="mt-1 text-[10px] uppercase font-bold text-teal-700 bg-teal-50 inline-block px-1.5 py-0.5 rounded">
                        {user.role} account
                      </div>
                    </div>

                    <div className="py-1">
                      {user.role === 'customer' && (
                        <button
                          onClick={() => { setCurrentView('customer_dash'); setIsUserDropdownOpen(false); }}
                          className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Calendar className="w-4 h-4 text-slate-400" />
                          Customer Dashboard
                        </button>
                      )}
                      {user.role === 'caregiver' && (
                        <button
                          onClick={() => { setCurrentView('caregiver_dash'); setIsUserDropdownOpen(false); }}
                          className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <Layers className="w-4 h-4 text-slate-400" />
                          Caregiver Dashboard
                        </button>
                      )}
                      {user.role === 'admin' && (
                        <button
                          onClick={() => { setCurrentView('admin_dash'); setIsUserDropdownOpen(false); }}
                          className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                        >
                          <ShieldCheck className="w-4 h-4 text-amber-500" />
                          Admin Console
                        </button>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        onClick={() => { logout(); setIsUserDropdownOpen(false); }}
                        className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => openAuthModal('register')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-sm"
                >
                  Join KindredCare
                </button>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Toggle navigation"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <button
            onClick={() => { setCurrentView('search'); setIsMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
          >
            Find Caregivers
          </button>
          <button
            onClick={() => { onOpenSafetyModal(); setIsMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Safety & Standards
          </button>
          <button
            onClick={() => { onOpenMembershipModal(); setIsMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            Family Membership Free Trial
          </button>

          {user?.role === 'customer' && (
            <button
              onClick={() => { setCurrentView('customer_dash'); setIsMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg"
            >
              My Bookings & Invoices
            </button>
          )}

          {user?.role === 'caregiver' && (
            <button
              onClick={() => { setCurrentView('caregiver_dash'); setIsMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm font-medium text-teal-700 bg-teal-50 rounded-lg"
            >
              Caregiver Portal
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              onClick={() => { setCurrentView('admin_dash'); setIsMobileMenuOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm font-medium text-amber-800 bg-amber-50 rounded-lg"
            >
              Admin Dashboard
            </button>
          )}
        </div>
      )}
    </header>
  );
};
