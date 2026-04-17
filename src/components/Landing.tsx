import React from 'react';
import { motion } from 'motion/react';
import { Search, Shield, Zap, Clock, Star, ArrowRight, AlertOctagon, User as UserIcon } from 'lucide-react';
import { StarRating } from './ui/common';
import { Store } from '../lib/store';
import { useAppContext } from '../context/AppContext';

export const Landing: React.FC<{ onGetStarted: () => void, onSearch: () => void }> = ({ onGetStarted, onSearch }) => {
  const { t, user, addNotification, language } = useAppContext();
  const [providers, setProviders] = React.useState<any[]>([]);
  const [isSosLoading, setIsSosLoading] = React.useState(false);

  React.useEffect(() => {
    Store.users.getAll().then(all => {
      setProviders(all.filter(u => u.role === 'provider' && u.isApproved).slice(0, 3));
    });
  }, []);

  const handleSOS = async () => {
    if (!user) {
      alert("Please login as a user to use SOS feature");
      return;
    }
    
    if (confirm("Confirm SOS Emergency Booking? This will auto-assign the nearest provider at 2x rate.")) {
      setIsSosLoading(true);
      try {
        await Store.bookings.sos(user.id);
        addNotification(user.id, "Emergency booking created! A professional is on the way.", "warning");
        alert("Emergency SOS Booking Created Successfully!");
      } catch (e) {
        alert("No providers available at the moment.");
      } finally {
        setIsSosLoading(false);
      }
    }
  };

  const FEATURE_CARDS = [
    { icon: <Shield className="text-blue-600" />, title: t('verifiedProviders'), desc: t('backgroundChecked') },
    { icon: <Zap className="text-amber-500" />, title: t('emergencyService'), desc: t('expertHelp') },
    { icon: <Clock className="text-emerald-500" />, title: t('fairPricing'), desc: t('noHiddenFees') }
  ];

  return (
    <div className="flex flex-col gap-20 pb-20 relative">
      {/* SOS Button */}
      {user?.role === 'user' && (
        <button 
          onClick={handleSOS}
          disabled={isSosLoading}
          className="fixed bottom-8 right-8 z-[60] bg-rose-600 hover:bg-rose-700 text-white p-4 rounded-full shadow-2xl flex items-center gap-2 font-black transition-all hover:scale-105 active:scale-95 border-4 border-white animate-pulse"
        >
          <AlertOctagon size={24} className={isSosLoading ? 'animate-spin' : ''} />
          <span className="hidden md:inline uppercase tracking-widest">{t('sosBooking')}</span>
        </button>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 pt-20 pb-32">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center mix-blend-overlay opacity-30" />
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center flex flex-col items-center">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-5xl md:text-7xl font-extrabold text-white mb-6 leading-tight tracking-tight uppercase italic tracking-tighter"
          >
            {t('heroTitle')}
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-lg md:text-xl text-slate-300 mb-10 max-w-2xl font-medium italic"
          >
            {t('heroSubtitle')}
          </motion.p>
          <motion.div 
             initial={{ y: 20, opacity: 0 }}
             animate={{ y: 0, opacity: 1 }}
             transition={{ delay: 0.2 }}
             className="flex flex-wrap gap-4 justify-center"
          >
            <button 
              onClick={onSearch}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-black text-lg flex items-center gap-2 transition-all shadow-xl shadow-blue-900/40 active:scale-95 uppercase italic tracking-tighter"
            >
              {t('bookNow')} <ArrowRight size={20} />
            </button>
            <button 
              onClick={onGetStarted}
              className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-full font-black text-lg transition-all active:scale-95 uppercase italic tracking-tighter"
            >
              {t('joinToday')}
            </button>
          </motion.div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 w-full">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-4xl font-black text-slate-900 uppercase italic tracking-tighter">{t('popularServices')}</h2>
            <p className="text-slate-500 mt-1 font-medium italic">{language === 'en' ? 'What can we help you with today?' : 'आज हम आपकी क्या मदद कर सकते हैं?'}</p>
          </div>
          <button onClick={onSearch} className="text-blue-600 font-black hover:underline uppercase tracking-widest text-xs italic">{t('viewAll')}</button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {Store.categories.getAll().map((cat, i) => (
            <motion.button
              key={cat}
              whileHover={{ y: -5 }}
              onClick={onSearch}
              className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-2xl transition-all text-center flex flex-col items-center group border-b-4 border-b-slate-100 hover:border-b-blue-600"
            >
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 mb-4 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
                <Search size={28} />
              </div>
              <h3 className="font-black text-slate-800 text-xs uppercase italic tracking-tighter">{cat}</h3>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-slate-50 py-32 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-20">
            <h2 className="text-4xl font-black text-slate-900 mb-4 italic uppercase tracking-tighter">{t('whyChooseUs')}</h2>
            <div className="w-24 h-2 bg-blue-600 mx-auto rounded-full" />
          </div>
          <div className="grid md:grid-cols-3 gap-10">
            {FEATURE_CARDS.map((card, i) => (
              <div key={i} className="bg-white p-10 rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all border-b-8 border-b-slate-100">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-8 text-3xl shadow-inner">
                  {card.icon}
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-4 italic uppercase tracking-tighter">{card.title}</h3>
                <p className="text-slate-600 leading-relaxed font-medium italic">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Top Providers */}
      <section className="max-w-7xl mx-auto px-4 w-full">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-4xl font-black text-slate-900 italic uppercase tracking-tighter">{t('verifiedProviders')}</h2>
            <p className="text-slate-500 mt-1 font-medium italic">{language === 'en' ? 'High-rated experts in your neighborhood.' : 'आपके मोहल्ले में उच्च रेटिंग वाले विशेषज्ञ।'}</p>
          </div>
          <button onClick={onSearch} className="text-blue-600 font-black hover:underline uppercase tracking-widest text-xs italic">{t('viewAll')}</button>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {providers.map((p, i) => (
            <div key={p.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-2xl transition-all flex flex-col group border-b-8 border-b-slate-50">
              <div className="h-2 bg-blue-600 w-full group-hover:h-4 transition-all" />
              <div className="p-8 flex flex-col flex-1">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center text-blue-600 shadow-inner group-hover:scale-110 transition-transform">
                    <UserIcon size={32} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 italic uppercase tracking-tighter">{p.name}</h3>
                    <p className="text-blue-600 font-black text-[10px] uppercase tracking-widest italic">{p.category} EXPERT</p>
                  </div>
                </div>
                <div className="flex items-center justify-between mb-6 pb-6 border-b border-slate-100 italic text-slate-500 font-medium">
                  <span className="text-xs uppercase tracking-widest font-black">{p.experience} {t('pointsAwarded')}</span>
                  <StarRating rating={p.rating || 0} />
                </div>
                <div className="mt-auto flex items-center justify-between">
                  <span className="text-slate-900 font-black text-2xl italic">₹{p.hourlyRate}/hr</span>
                  <button 
                    onClick={onSearch}
                    className="bg-slate-900 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-black transition-all active:scale-95 uppercase italic tracking-tighter"
                  >
                    {t('bookNow')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4 w-full">
        <div className="bg-gradient-to-br from-blue-700 to-indigo-800 rounded-3xl p-10 md:p-20 text-center relative overflow-hidden shadow-2xl border-4 border-white/20">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-400/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl" />
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6 relative z-10 uppercase tracking-tighter">{t('ctaTitle')}</h2>
          <p className="text-blue-100 text-lg mb-10 max-w-xl mx-auto relative z-10 italic">{t('ctaSub')}</p>
          <button 
            onClick={onGetStarted}
            className="bg-white text-blue-700 px-10 py-5 rounded-full font-black text-xl hover:bg-blue-50 transition-all shadow-xl active:scale-95 relative z-10 uppercase tracking-widest"
          >
            {t('joinToday')}
          </button>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="border-t border-slate-200 pt-16 mt-20 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12 text-slate-600">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-2xl font-black text-slate-900 mb-4 italic uppercase tracking-tighter">QuickService</h3>
            <p className="max-w-sm italic text-sm">{t('footerBrand')}</p>
          </div>
          <div>
            <h4 className="font-black text-slate-900 mb-4 uppercase text-[10px] tracking-widest">{t('company')}</h4>
            <ul className="space-y-2 text-sm font-medium italic">
              <li><a href="#" className="hover:text-blue-600 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Privacy Policy</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-black text-slate-900 mb-4 uppercase text-[10px] tracking-widest">Connect</h4>
            <ul className="space-y-2 text-sm font-medium italic">
              <li><a href="#" className="hover:text-blue-600 transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Twitter</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Instagram</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 pt-16 pb-8 text-center text-[10px] font-black tracking-widest text-slate-400 uppercase">
          © {new Date().getFullYear()} QuickService Technologies Inc. All rights reserved.
        </div>
      </footer>
    </div>
  );
};
