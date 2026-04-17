import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, X, Calendar, Clock, Star, ChevronRight, CheckCircle, Calculator, Repeat, Plus, Minus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Store } from '../lib/store';
import { User, Booking } from '../types';
import { StarRating, Badge } from './ui/common';

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning (9 AM - 12 PM)' },
  { id: 'afternoon', label: 'Afternoon (12 PM - 5 PM)' },
  { id: 'evening', label: 'Evening (5 PM - 9 PM)' }
];

export const BookingPage: React.FC<{ onAuthRequired: () => void }> = ({ onAuthRequired }) => {
  const { user, addNotification, t, language } = useAppContext();
  const { showToast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<User | null>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingSlot, setBookingSlot] = useState(TIME_SLOTS[0].label);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [allProviders, setAllProviders] = useState<User[]>([]);

  // Advanced Booking State
  const [bookingHours, setBookingHours] = useState(2);
  const [includeMaterials, setIncludeMaterials] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringWeeks, setRecurringWeeks] = useState(4);

  const categories = Store.categories.getAll();

  useEffect(() => {
    Store.users.getAll().then(setAllProviders);
  }, []);

  const estimatedTotal = useMemo(() => {
    if (!selectedProvider) return 0;
    const base = selectedProvider.hourlyRate || 500;
    const day = new Date(bookingDate).getDay();
    const isWeekend = day === 0 || day === 6;
    
    let total = base * bookingHours;
    if (includeMaterials) total += 500; // Flat materials cost estimate
    if (isEmergency) total *= 1.5; // Emergency surcharge
    if (isWeekend) total += 200; // Weekend surcharge
    
    return Math.round(total);
  }, [selectedProvider, bookingHours, includeMaterials, isEmergency, bookingDate]);

  const providers = useMemo(() => {
    return allProviders.filter(u => 
      u.role === 'provider' && 
      u.status !== 'Offline' &&
      u.isApproved &&
      (!selectedCategory || u.category === selectedCategory) &&
      (u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
       u.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
       (u.location && u.location.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  }, [searchQuery, selectedCategory, allProviders]);

  const handleBookNow = (p: User) => {
    if (!user) {
      showToast('Please login to book a service.', 'info');
      onAuthRequired();
      return;
    }
    setSelectedProvider(p);
    setShowBookingModal(true);
  };

  const confirmBooking = async () => {
    if (!selectedProvider || !user) return;
    
    setIsProcessing(true);
    
    try {
      const existing = await Store.bookings.getAll();
      const bookingIdRoot = 'QS' + Date.now();
      const recurringGroupId = isRecurring ? 'REC-' + Date.now() : undefined;
      
      const day = new Date(bookingDate).getDay();
      const bookingIsWeekend = day === 0 || day === 6;

      const createBookingInstance = async (date: string, id: string) => {
        const newBooking: Booking = {
          id,
          userId: user.id,
          providerId: selectedProvider.id,
          providerName: selectedProvider.name,
          service: selectedProvider.category || 'General',
          date,
          timeSlot: bookingSlot,
          totalCost: estimatedTotal,
          status: 'Pending',
          isUrgent: isEmergency,
          isEmergency: isEmergency,
          hours: bookingHours,
          materialsCost: includeMaterials ? 500 : 0,
          isWeekend: bookingIsWeekend,
          recurringGroupId,
          createdAt: new Date().toISOString()
        };
        await Store.bookings.add(newBooking);
      };

      if (isRecurring) {
        for (let i = 0; i < recurringWeeks; i++) {
          const d = new Date(bookingDate);
          d.setDate(d.getDate() + (i * 7));
          const dateStr = d.toISOString().split('T')[0];
          await createBookingInstance(dateStr, `${bookingIdRoot}-${i}`);
        }
      } else {
        await createBookingInstance(bookingDate, bookingIdRoot);
      }

      await addNotification(selectedProvider.id, `New booking ${isRecurring ? 'recurring ' : ''}request from ${user.name} for ${bookingDate}`, 'info');
      setBookingSuccess(bookingIdRoot);
      showToast('Booking request sent successfully!', 'success');
    } catch (err) {
      showToast('Booking failed.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const closeModals = () => {
    setShowBookingModal(false);
    setSelectedProvider(null);
    setBookingSuccess(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight italic uppercase">{t('findServices')}</h1>
          <p className="text-slate-500 font-medium italic opacity-80">{t('verifiedLocation')}</p>
        </div>
        <div className="relative w-full md:w-96 shadow-xl shadow-slate-200">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text"
            className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all font-medium text-slate-800"
            placeholder={t('searchPlaceholder')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar mb-8 -mx-4 px-4 font-black italic tracking-tighter">
        <button 
          onClick={() => setSelectedCategory(null)}
          className={`px-6 py-2 rounded-full font-bold whitespace-nowrap transition-all border uppercase ${!selectedCategory ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400'}`}
        >
          {t('allServices')}
        </button>
        {categories.map(cat => (
          <button 
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-6 py-2 rounded-full font-bold whitespace-nowrap transition-all border uppercase ${selectedCategory === cat ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Providers list */}
      {providers.length === 0 ? (
        <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
          <Search size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-xl font-bold text-slate-800">{t('noProviders')}</h3>
          <p className="text-slate-500">{t('tryAdjust')}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {providers.map((p, i) => (
            <motion.div 
              layout
              key={p.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-2xl transition-all group overflow-hidden flex flex-col border-b-8 border-b-blue-600"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
                      <Star size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 leading-tight italic uppercase">{p.name}</h3>
                      <p className="text-blue-600 text-sm font-bold flex items-center gap-1">
                        <Badge variant="primary">{p.category}</Badge>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-lg text-sm font-bold inline-block font-mono tracking-tighter">
                      ₹{p.hourlyRate}/hr
                    </div>
                  </div>
                </div>

                <div className="space-y-3 mb-8 italic">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span className="text-slate-400 flex items-center gap-1.5 uppercase tracking-widest text-[10px]"><Clock size={16}/> {t('experience')}</span>
                    <span className="text-slate-700 font-black tracking-tighter">{p.experience} {t('years')}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span className="text-slate-400 flex items-center gap-1.5 uppercase tracking-widest text-[10px]"><Star size={16}/> {t('rating')}</span>
                    <StarRating rating={p.rating || 0} />
                  </div>
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span className="text-slate-400 flex items-center gap-1.5 uppercase tracking-widest text-[10px]"><MapPin size={16}/> {t('selectDate')}</span>
                    <span className="text-slate-700 font-bold truncate max-w-[120px]">{p.location || 'Local Area'}</span>
                  </div>
                </div>

                <button 
                  onClick={() => handleBookNow(p)}
                  className="w-full bg-slate-900 group-hover:bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg uppercase tracking-widest text-xs"
                >
                  {t('bookAppointment')} <ChevronRight size={18} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      <AnimatePresence>
        {showBookingModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 1 }}
              onClick={closeModals}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-2xl overflow-hidden border-8 border-slate-100"
            >
              {bookingSuccess ? (
                <div className="p-12 text-center">
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6"
                  >
                    <CheckCircle size={40} />
                  </motion.div>
                  <h3 className="text-3xl font-extrabold text-slate-900 mb-2 uppercase tracking-tighter">{t('bookingRequested')}</h3>
                  <p className="text-slate-500 mb-8 font-medium italic">{t('willReview')}</p>
                  <div className="bg-slate-50 p-6 rounded-2xl mb-8 border border-slate-100">
                    <div className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">{t('bookingId')}</div>
                    <div className="text-2xl font-mono font-bold text-slate-800">{bookingSuccess}</div>
                  </div>
                  <button 
                    onClick={closeModals}
                    className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-all active:scale-95 uppercase"
                  >
                    {t('closeBack')}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col h-[85vh]">
                  <div className="bg-slate-900 p-8 flex items-center justify-between border-b-4 border-b-blue-600">
                    <div className="flex items-center gap-4">
                       <Calculator className="text-blue-400" size={32} />
                       <div>
                         <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter">{t('bookService')}</h3>
                         <p className="text-slate-400 text-sm italic opacity-70">{selectedProvider?.category} {t('specialist')}</p>
                       </div>
                    </div>
                    <button onClick={closeModals} className="p-3 bg-white/10 text-white rounded-full hover:bg-white/20 transition-colors">
                      <X size={24} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-8 no-scrollbar bg-slate-50/50">
                    <div className="grid md:grid-cols-2 gap-8">
                       <div className="space-y-6">
                          <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Calendar size={14} className="text-blue-600" /> {t('selectDate')}
                            </label>
                            <input 
                              type="date" 
                              min={new Date().toISOString().split('T')[0]}
                              value={bookingDate}
                              onChange={e => setBookingDate(e.target.value)}
                              className="w-full bg-white border-2 border-slate-100 rounded-2xl p-4 font-black italic text-slate-700 focus:border-blue-500 outline-none transition-all shadow-sm"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                              <Clock size={14} className="text-blue-600" /> {t('chooseTime')}
                            </label>
                            <div className="grid grid-cols-1 gap-2">
                              {TIME_SLOTS.map(slot => (
                                <button
                                  key={slot.id}
                                  onClick={() => setBookingSlot(slot.label)}
                                  className={`p-4 rounded-2xl border-2 text-left font-black italic transition-all uppercase text-xs tracking-tighter ${bookingSlot === slot.label ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-md' : 'border-white bg-white text-slate-400 hover:border-slate-100'}`}
                                >
                                  {slot.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Recurring Option */}
                          <div className="p-4 bg-white rounded-2xl border-2 border-slate-100 shadow-sm">
                             <label className="flex items-center gap-3 cursor-pointer group">
                                <input 
                                  type="checkbox" 
                                  checked={isRecurring} 
                                  onChange={e => setIsRecurring(e.target.checked)}
                                  className="w-5 h-5 rounded accent-blue-600 cursor-pointer"
                                />
                                <div className="flex-1 font-black italic text-sm text-slate-700 uppercase tracking-tight flex items-center gap-2">
                                  <Repeat size={16} className="text-blue-600" /> Recurring Booking
                                </div>
                             </label>
                             {isRecurring && (
                               <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                  <span className="text-[10px] font-black uppercase text-slate-400 italic">Duration (Weeks)</span>
                                  <div className="flex items-center gap-4">
                                     <button onClick={() => setRecurringWeeks(Math.max(2, recurringWeeks - 1))} className="p-1 bg-slate-100 rounded hover:bg-slate-200"><Minus size={14}/></button>
                                     <span className="font-black italic text-blue-600">{recurringWeeks}</span>
                                     <button onClick={() => setRecurringWeeks(Math.min(12, recurringWeeks + 1))} className="p-1 bg-slate-100 rounded hover:bg-slate-200"><Plus size={14}/></button>
                                  </div>
                               </div>
                             )}
                          </div>
                       </div>

                       {/* Price Estimator UI */}
                       <div className="bg-white rounded-3xl border-2 border-slate-200 p-6 flex flex-col border-b-8 border-b-slate-900">
                          <h4 className="text-sm font-black italic uppercase text-slate-800 flex items-center gap-2 mb-6">
                            <Calculator size={18} className="text-blue-600" /> {t('calculatePrice')}
                          </h4>
                          
                          <div className="space-y-4">
                            <div>
                               <div className="flex justify-between items-center mb-2">
                                 <span className="text-[10px] uppercase font-black text-slate-400 italic">{t('hoursSlider')}</span>
                                 <span className="text-sm font-black italic text-blue-600">{bookingHours} hrs</span>
                               </div>
                               <input 
                                  type="range" min="1" max="8" step="1"
                                  value={bookingHours}
                                  onChange={e => setBookingHours(parseInt(e.target.value))}
                                  className="w-full accent-blue-600"
                               />
                            </div>

                            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                               <span className="text-[10px] uppercase font-black text-slate-400 italic">{t('materials')}</span>
                               <button 
                                 onClick={() => setIncludeMaterials(!includeMaterials)}
                                 className={`w-10 h-5 rounded-full relative transition-colors ${includeMaterials ? 'bg-blue-600' : 'bg-slate-300'}`}
                               >
                                 <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${includeMaterials ? 'left-6' : 'left-1'}`} />
                               </button>
                            </div>

                            <div className="flex items-center justify-between p-3 bg-rose-50 rounded-xl border border-rose-100">
                               <div className="flex flex-col">
                                 <span className="text-[10px] uppercase font-black text-rose-600 italic tracking-tighter">{t('emergencySurcharge')}</span>
                                 <span className="text-[8px] font-black uppercase text-rose-400">1.5x Premium Rate</span>
                               </div>
                               <button 
                                 onClick={() => setIsEmergency(!isEmergency)}
                                 className={`w-10 h-5 rounded-full relative transition-colors ${isEmergency ? 'bg-rose-600' : 'bg-rose-200'}`}
                               >
                                 <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${isEmergency ? 'left-6' : 'left-1'}`} />
                               </button>
                            </div>
                            
                            <div className="mt-6 pt-6 border-t-2 border-dashed border-slate-100">
                               <div className="flex justify-between items-center text-slate-400 text-[10px] font-black uppercase italic mb-1">
                                  <span>{t('estimatedCost')}</span>
                                  {isRecurring && <span>x {recurringWeeks} Weeks</span>}
                               </div>
                               <div className="flex items-end gap-1">
                                  <span className="text-3xl font-black italic text-slate-900 tracking-tighter">₹{estimatedTotal * (isRecurring ? recurringWeeks : 1)}</span>
                                  <span className="text-[10px] font-black text-slate-400 mb-2 uppercase">incl. taxes</span>
                               </div>
                            </div>
                          </div>
                       </div>
                    </div>
                  </div>

                  <div className="p-8 bg-white border-t-2 border-slate-100">
                     <button 
                      onClick={confirmBooking}
                      disabled={isProcessing}
                      className="w-full bg-slate-900 hover:bg-blue-600 text-white py-6 rounded-3xl font-black italic text-xl transition-all shadow-xl active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3 uppercase tracking-tighter"
                    >
                      {isProcessing ? (
                        <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <CheckCircle size={24} />
                          {isRecurring ? `Schedule Recurring Session` : t('confirmBooking')}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
