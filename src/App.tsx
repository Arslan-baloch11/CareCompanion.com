import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { CurrencyProvider, useCurrency } from './context/CurrencyContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { CaregiverCard } from './components/CaregiverCard.tsx';
import { CaregiverSearchDirectory } from './components/CaregiverSearchDirectory.tsx';
import { CaregiverDetailModal } from './components/CaregiverDetailModal.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { PaymentModal } from './components/PaymentModal.tsx';
import { CustomerDashboard } from './components/CustomerDashboard.tsx';
import { CaregiverDashboard } from './components/CaregiverDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { ChatDrawer } from './components/ChatDrawer.tsx';
import { ReviewModal } from './components/ReviewModal.tsx';
import { DisputeModal } from './components/DisputeModal.tsx';
import { SafetyStandardsModal } from './components/SafetyStandardsModal.tsx';
import { SubscriptionModal } from './components/SubscriptionModal.tsx';
import { Footer } from './components/Footer.tsx';
import { Booking, CaregiverProfile, Review, ServiceType } from './types/index.ts';
import { safeParseJson } from './lib/safeJson.ts';
import { apiUrl } from './lib/api.ts';
import { ShieldCheck, Heart, Sparkles, CheckCircle2, Star, Calendar, MessageSquare, ArrowRight } from 'lucide-react';

function AppContent() {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();

  // Navigation View State
  const [currentView, setCurrentView] = useState<'home' | 'search' | 'customer_dash' | 'caregiver_dash' | 'admin_dash' | 'safety' | 'membership'>('home');

  // Featured Caregivers on Home
  const [featuredCaregivers, setFeaturedCaregivers] = useState<CaregiverProfile[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);

  // Modals & Drawers
  const [selectedCaregiverForModal, setSelectedCaregiverForModal] = useState<CaregiverProfile | null>(null);
  const [bookingCaregiver, setBookingCaregiver] = useState<CaregiverProfile | null>(null);
  const [bookingDraft, setBookingDraft] = useState<any | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  
  // Review & Dispute
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<Booking | null>(null);
  const [selectedBookingForDispute, setSelectedBookingForDispute] = useState<Booking | null>(null);

  // Chat
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatTargetUserId, setChatTargetUserId] = useState<string>('user_care_sarah');
  const [chatTargetUserName, setChatTargetUserName] = useState<string>('Sarah Mitchell, RN');

  // Safety & Subscription Modals
  const [isSafetyModalOpen, setIsSafetyModalOpen] = useState<boolean>(false);
  const [isMembershipModalOpen, setIsMembershipModalOpen] = useState<boolean>(false);

  // Home search query pass-through
  const [searchFilters, setSearchFilters] = useState<{ service?: ServiceType | 'all'; city?: string; day?: string }>({
    service: 'all',
    city: '',
    day: 'all'
  });

  const loadInitialData = async () => {
    try {
      const [cgRes, revRes] = await Promise.all([
        fetch(apiUrl('/api/caregivers')),
        fetch(apiUrl('/api/reviews'))
      ]);
      const [cgData, revData] = await Promise.all([safeParseJson<any>(cgRes), safeParseJson<any>(revRes)]);

      if (cgData.success) {
        setFeaturedCaregivers(cgData.caregivers);
      }
      if (revData.success) {
        setAllReviews(revData.reviews);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (currentView === 'admin_dash' && user?.role !== 'admin') {
      setCurrentView('home');
    }
  }, [currentView, user]);

  const handleSearchFromHero = (filters: { service?: ServiceType | 'all'; city?: string; day?: string }) => {
    setSearchFilters(filters);
    setCurrentView('search');
  };

  const handleOpenChat = (targetUserId?: string, targetUserName?: string) => {
    if (targetUserId && targetUserName) {
      setChatTargetUserId(targetUserId);
      setChatTargetUserName(targetUserName);
    } else {
      // Default to primary companion Sarah
      setChatTargetUserId('user_care_sarah');
      setChatTargetUserName('Sarah Mitchell, RN');
    }
    setIsChatOpen(true);
  };

  const handleProceedToPayment = (draft: any) => {
    setBookingDraft(draft);
    setBookingCaregiver(null);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (_booking: Booking) => {
    setCurrentView('customer_dash');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans antialiased selection:bg-teal-100 selection:text-teal-900">
      
      {/* 3-Zone Navigation Header */}
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        unreadCount={1}
        onOpenChat={() => handleOpenChat()}
        onOpenSafetyModal={() => setIsSafetyModalOpen(true)}
        onOpenMembershipModal={() => setIsMembershipModalOpen(true)}
      />

      {/* Main Body Routing */}
      <main className="flex-1">
        
        {/* VIEW 1: HOME PAGE */}
        {currentView === 'home' && (
          <div>
            
            {/* Hero Section */}
            <HeroSection
              onSearch={handleSearchFromHero}
              onOpenSafetyModal={() => setIsSafetyModalOpen(true)}
            />

            {/* Featured Verified Companions Section */}
            <section className="py-14 sm:py-20 bg-slate-50/60 border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <div className="text-xs font-bold text-teal-800 uppercase tracking-wider">
                      Verified Care Registry
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                      Featured Companions in Your Region
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Every professional has completed identity validation, licensing checks, and 7-year background screening.
                    </p>
                  </div>

                  <button
                    onClick={() => setCurrentView('search')}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1 self-start sm:self-auto group"
                  >
                    <span>View all registered caregivers</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                {/* 6 Featured Verified Companion Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredCaregivers
                    .filter((cg) => cg.verificationStatus === 'verified')
                    .slice(0, 6)
                    .map((cg) => (
                      <CaregiverCard
                        key={cg.id}
                        caregiver={cg}
                        onSelect={(caregiver) => setSelectedCaregiverForModal(caregiver)}
                        onBook={(caregiver) => setBookingCaregiver(caregiver)}
                        onChat={(caregiver) => handleOpenChat(caregiver.userId, caregiver.name)}
                      />
                    ))}
                </div>

              </div>
            </section>

            {/* 3-Step Trust & Service Mechanism */}
            <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                
                <div className="text-center max-w-2xl mx-auto mb-14">
                  <div className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                    How KindredCare Works
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5">
                    Thoughtful, stress-free care arrangements for families
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2">
                    Transparent rates, conflict-free scheduling, and verified companions who treat your loved ones like family.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  
                  {/* Step 1 */}
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 font-bold font-mono text-base flex items-center justify-center">
                      01
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Search & Inspect Credentials
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Filter by specific daily living assistance needs, hourly rates, and availability. Review authentic nurse licenses and background verification badges.
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 font-bold font-mono text-base flex items-center justify-center">
                      02
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Direct Scheduling & Chat
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Specify exact hours, custom care preferences (meals, mobility, medications), and chat directly with your assigned companion before their arrival.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-teal-400 font-bold font-mono text-base flex items-center justify-center">
                      03
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Escrow-Protected Visits
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Your payment is held securely in escrow until the session concludes. Full transparent invoices, 24/7 family support, and easy rescheduling.
                    </p>
                  </div>

                </div>

              </div>
            </section>

            {/* Testimonials / Social Proof Section */}
            <section className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                
                <div className="text-center max-w-xl mx-auto mb-12">
                  <div className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                    Genuine Family Feedback
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                    Trusted by families across three continents
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {allReviews.slice(0, 3).map((rev) => (
                    <div key={rev.id} className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                            />
                          ))}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 italic leading-relaxed">
                          "{rev.comment}"
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <strong className="text-slate-900 block">{rev.customerName}</strong>
                          <span className="text-slate-400 text-[11px] capitalize">{rev.serviceType.replace('_', ' ')}</span>
                        </div>
                        <span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified Visit
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            </section>

            {/* Free Trial Banner / CTA */}
            <section className="py-14 sm:py-16 bg-slate-900 text-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="max-w-2xl space-y-2 text-center lg:text-left">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 bg-teal-950 px-3 py-1 rounded-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>30-Day Family Guardian Trial</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Start your first month of family care with 0% booking fees.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    Experience priority companion matching, dedicated family care coordinator assistance, and flexible cancellation.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <button
                    onClick={() => setIsMembershipModalOpen(true)}
                    className="px-6 py-3 text-xs font-bold text-slate-900 bg-teal-400 hover:bg-teal-300 rounded-xl transition-colors shadow-sm whitespace-nowrap"
                  >
                    Activate 30-Day Free Trial
                  </button>
                  <button
                    onClick={() => setCurrentView('search')}
                    className="px-6 py-3 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors whitespace-nowrap"
                  >
                    Browse Caregivers
                  </button>
                </div>
              </div>
            </section>

          </div>
        )}

        {/* VIEW 2: SEARCH DIRECTORY */}
        {currentView === 'search' && (
          <CaregiverSearchDirectory
            initialService={searchFilters.service}
            initialCity={searchFilters.city}
            initialDay={searchFilters.day}
            onSelectCaregiver={(cg) => setSelectedCaregiverForModal(cg)}
            onBookCaregiver={(cg) => setBookingCaregiver(cg)}
            onChatCaregiver={(cg) => handleOpenChat(cg.userId, cg.name)}
          />
        )}

        {/* VIEW 3: CUSTOMER DASHBOARD */}
        {currentView === 'customer_dash' && (
          <CustomerDashboard
            onOpenChatWithCaregiver={(id, name) => handleOpenChat(id, name)}
            onOpenReviewModal={(booking) => setSelectedBookingForReview(booking)}
            onOpenDisputeModal={(booking) => setSelectedBookingForDispute(booking)}
            onBookAgain={(cg) => setBookingCaregiver(cg)}
            onFindCaregivers={() => setCurrentView('search')}
          />
        )}

        {/* VIEW 4: CAREGIVER DASHBOARD */}
        {currentView === 'caregiver_dash' && (
          <CaregiverDashboard
            onOpenChatWithCustomer={(id, name) => handleOpenChat(id, name)}
          />
        )}

        {/* VIEW 5: ADMIN DASHBOARD (OWNER ONLY) */}
        {currentView === 'admin_dash' && user?.role === 'admin' && (
          <AdminDashboard />
        )}

      </main>

      {/* Modals & Overlays */}
      
      {/* Caregiver Detail Full Profile Modal */}
      <CaregiverDetailModal
        caregiver={selectedCaregiverForModal}
        reviews={allReviews}
        isOpen={Boolean(selectedCaregiverForModal)}
        onClose={() => setSelectedCaregiverForModal(null)}
        onBook={(cg) => {
          setSelectedCaregiverForModal(null);
          setBookingCaregiver(cg);
        }}
        onChat={(cg) => handleOpenChat(cg.userId, cg.name)}
      />

      {/* Booking Scheduling Modal */}
      <BookingModal
        caregiver={bookingCaregiver}
        isOpen={Boolean(bookingCaregiver)}
        onClose={() => setBookingCaregiver(null)}
        onProceedToPayment={handleProceedToPayment}
      />

      {/* Stripe Payment Checkout Modal */}
      <PaymentModal
        bookingDraft={bookingDraft}
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={handlePaymentSuccess}
      />

      {/* Review Modal */}
      <ReviewModal
        booking={selectedBookingForReview}
        isOpen={Boolean(selectedBookingForReview)}
        onClose={() => setSelectedBookingForReview(null)}
        onSubmitted={() => loadInitialData()}
      />

      {/* Dispute Modal */}
      <DisputeModal
        booking={selectedBookingForDispute}
        isOpen={Boolean(selectedBookingForDispute)}
        onClose={() => setSelectedBookingForDispute(null)}
        onSubmitted={() => {}}
      />

      {/* Safety Standards Modal */}
      <SafetyStandardsModal
        isOpen={isSafetyModalOpen}
        onClose={() => setIsSafetyModalOpen(false)}
      />

      {/* Subscription Trial Modal */}
      <SubscriptionModal
        isOpen={isMembershipModalOpen}
        onClose={() => setIsMembershipModalOpen(false)}
      />

      {/* Auth Modal with OTP Verification */}
      <AuthModal />

      {/* Real-Time Chat Drawer */}
      <ChatDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        targetUserId={chatTargetUserId}
        targetUserName={chatTargetUserName}
      />

      {/* Quiet Dignified Footer */}
      <Footer
        onNavigate={(view) => setCurrentView(view)}
        onOpenSafetyModal={() => setIsSafetyModalOpen(true)}
        onOpenMembershipModal={() => setIsMembershipModalOpen(true)}
      />

    </div>
  );
}

export default function App() {
  return (
    <CurrencyProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </CurrencyProvider>
  );
}
