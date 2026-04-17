import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Star, 
  History, 
  MessageSquare, 
  ArrowRight,
  User,
  Activity,
  Phone,
  MessageCircle,
  Repeat,
  Award,
  Crown
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Store } from '../lib/store';
import { Booking, User as UserType } from '../types';
import { Badge, StarRating } from './ui/common';

export const UserDashboard: React.FC = () => {
  const { user, t, language } = useAppContext();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [providers, setProviders] = useState<Record<string, UserType>>({});
  const [showReviewModal, setShowReviewModal] = useState<Booking | null>(null);
  const [reviewData, setReviewData] = useState({ rating: 5, comment: '' });
  const [loading, setLoading] = useState(false);

  const fetchBookings = async () => {
    if (user) {
      const data = await Store.bookings.getByUser(user.id);
      setBookings(data.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      
      // Load relevant provider details for contacts
      const pIds = Array.from(new Set(data.filter(b => b.status === 'Confirmed' || b.status === 'Completed').map(b => b.providerId)));
      const pData: Record<string, UserType> = {};
      for (const pid of pIds) {
        const p = await Store.users.getById(pid);
        if (p) pData[pid] = p;
      }
      setProviders(pData);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const getTierIcon = (tier: string) => {
    switch(tier) {
      case 'Gold': return <Crown className="text-amber-400" size={20} />;
      case 'Silver': return <Award className="text-slate-400" size={20} />;
      default: return <Award className="text-orange-400" size={20} />;
    }
  };

  const handleSubmitReview = async () => {
    if (!showReviewModal || !user) return;
    setLoading(true);
    
    try {
      const review = {
        id: 'R' + Date.now(),
        bookingId: showReviewModal.id,
        userId: user.id,
        providerId: showReviewModal.providerId,
        rating: reviewData.rating,
        comment: reviewData.comment,
        date: new Date().toISOString()
      };

      await Store.reviews.add(review);
      
      // Update booking status to reviewed
      await Store.bookings.update({ ...showReviewModal, reviewed: true });
      
      // Update provider general rating (simulated logic)
      const provider = await Store.users.getById(showReviewModal.providerId);
      if (provider) {
        const pReviews = await Store.reviews.getByProvider(provider.id);
        const avg = pReviews.reduce((sum, r) => sum + r.rating, 0) / pReviews.length;
        await Store.users.update({ ...provider, rating: avg });
      }

      showToast('Thank you for your feedback!', 'success');
      setShowReviewModal(null);
      setReviewData({ rating: 5, comment: '' });
      fetchBookings();
    } catch (err) {
      showToast('Failed to submit review.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight italic uppercase">{t('userDashboard')}</h1>
          <p className="text-slate-500 font-medium italic opacity-80">{t('welcomeBack')}, {user?.name}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 bg-white p-3 rounded-2xl shadow-sm border border-slate-100 border-b-4 border-b-blue-600">
             <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Crown size={24} />
             </div>
             <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('loyaltyPoints')}</p>
                <p className="text-slate-900 font-black text-xl">{user?.loyaltyPoints || 0}</p>
             </div>
          </div>

          <div className="flex items-center gap-4 bg-slate-900 p-3 rounded-2xl shadow-xl border-b-4 border-b-amber-500">
             <div className="w-12 h-12 rounded-xl bg-white/10 text-amber-400 flex items-center justify-center">
                {getTierIcon(user?.tier || 'Bronze')}
             </div>
             <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('rewardTier')}</p>
                <p className="text-amber-400 font-black text-xl italic uppercase font-mono">{user?.tier || 'Bronze'}</p>
             </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-12 space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden border-b-8 border-b-slate-100">
             <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <h3 className="font-black text-slate-800 flex items-center gap-2 italic uppercase tracking-tighter">
                  <History size={20} className="text-blue-600" /> {t('recentBookings')}
                </h3>
                <Badge variant="secondary">{bookings.length} {t('pointsAwarded')}</Badge>
             </div>
             
             {bookings.length === 0 ? (
                <div className="p-20 text-center flex flex-col items-center">
                   <Activity size={48} className="text-slate-200 mb-4" />
                   <p className="text-slate-500 font-medium italic">{t('noProviders')}</p>
                   <button className="mt-4 text-blue-600 font-black hover:underline uppercase text-sm tracking-widest">{t('bookNow')}</button>
                </div>
             ) : (
                <div className="overflow-x-auto">
                   <table className="w-full text-left border-collapse">
                     <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-6 italic">{t('service')}</th>
                          <th className="px-6 py-6 italic">{t('selectDate')}</th>
                          <th className="px-6 py-6 italic">{t('status')}</th>
                          <th className="px-6 py-6 italic">{t('hourlyPrice')}</th>
                          <th className="px-6 py-6 text-right italic">{t('urgent')}</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100 font-medium italic">
                       {bookings.map(b => (
                         <tr key={b.id} className="hover:bg-slate-50/50 transition-colors group">
                           <td className="px-6 py-8">
                              <div className="flex items-start gap-3">
                                <div className="p-2 bg-slate-100 rounded-lg text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                                   {b.recurringGroupId ? <Repeat size={16}/> : <Activity size={16}/>}
                                </div>
                                <div>
                                  <div className="font-black text-slate-900 uppercase tracking-tighter text-lg">{b.service}</div>
                                  <p className="text-xs text-slate-400 font-bold uppercase tracking-tight">Provider: {b.providerName}</p>
                                  {(b.status === 'Confirmed' || b.status === 'Completed') && providers[b.providerId] && (
                                    <div className="flex items-center gap-4 mt-3">
                                      <a 
                                        href={`tel:${providers[b.providerId].phone}`}
                                        className="flex items-center gap-1.5 text-xs font-black text-blue-600 bg-blue-50 px-2 py-1 rounded hover:bg-blue-100 transition-all uppercase"
                                      >
                                        <Phone size={12} /> {language === 'en' ? 'Call' : 'कॉल करें'}
                                      </a>
                                      <a 
                                        href={`https://wa.me/${providers[b.providerId].phone?.replace(/\D/g,'')}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-1.5 text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded hover:bg-emerald-100 transition-all uppercase"
                                      >
                                        <MessageCircle size={12} /> {language === 'en' ? 'WhatsApp' : 'व्हाट्सएप'}
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </div>
                           </td>
                           <td className="px-6 py-8">
                              <div className="text-slate-900 font-black tracking-tighter">{new Date(b.date).toLocaleDateString()}</div>
                              <div className="flex items-center gap-1.5 text-slate-400 text-xs font-bold uppercase mt-1 tracking-widest"><Clock size={12}/> {b.timeSlot}</div>
                           </td>
                           <td className="px-6 py-8">
                              <Badge variant={
                                b.status === 'Completed' ? 'success' : 
                                b.status === 'Cancelled' ? 'error' : 
                                b.status === 'Pending' ? 'warning' : 'primary'
                              }>{b.status}</Badge>
                              {b.recurringGroupId && <div className="mt-1 text-[8px] font-black text-blue-500 uppercase tracking-widest">Recurring Plan</div>}
                           </td>
                           <td className="px-6 py-8">
                             <div className="text-slate-900 font-black text-lg">₹{b.totalCost}</div>
                             {b.hours && <div className="text-[10px] text-slate-400 font-bold italic uppercase tracking-tighter">{b.hours} hrs @ {Math.round(b.totalCost/b.hours)}/hr</div>}
                           </td>
                           <td className="px-6 py-8 text-right">
                              <div className="flex flex-col items-end gap-2">
                                {b.isUrgent && <span className="text-[10px] bg-rose-100 text-rose-600 px-2 py-0.5 rounded font-black italic border border-rose-200">URGENT</span>}
                                {b.status === 'Completed' && !b.reviewed && (
                                  <button 
                                   onClick={() => setShowReviewModal(b)}
                                   className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-md active:scale-95"
                                  >
                                    {t('rateJob')}
                                  </button>
                                )}
                                {b.reviewed && <span className="text-slate-300 text-[10px] font-black uppercase italic tracking-widest">Reviewed</span>}
                              </div>
                           </td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                </div>
             )}
          </div>
        </div>
      </div>

      {/* Review Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowReviewModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl p-8 overflow-hidden border-8 border-slate-100"
            >
              <h3 className="text-2xl font-black text-slate-900 mb-2 italic uppercase tracking-tighter">{t('rateJob')}</h3>
              <p className="text-slate-500 font-medium italic mb-8 opacity-70">{t('willReview')} {showReviewModal.providerName}?</p>
              
              <div className="space-y-6">
                <div className="flex flex-col items-center gap-2 bg-slate-50 p-6 rounded-2xl border-2 border-slate-100">
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest leading-none mb-2">{t('rating')}</p>
                  <StarRating 
                    rating={reviewData.rating} 
                    interactive 
                    onRatingChange={r => setReviewData({...reviewData, rating: r})} 
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest">{t('comment')}</label>
                  <textarea 
                    value={reviewData.comment}
                    onChange={e => setReviewData({...reviewData, comment: e.target.value})}
                    placeholder={t('tryAdjust')}
                    rows={4}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-blue-500 outline-none transition-all resize-none font-medium italic"
                  />
                </div>

                <button 
                  onClick={handleSubmitReview}
                  disabled={loading}
                  className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black italic text-lg hover:bg-blue-600 transition-all flex items-center justify-center gap-2 shadow-xl disabled:opacity-50 uppercase tracking-tighter"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : t('submitFeedback')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
