import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CheckCircle2, 
  XSquare, 
  Power, 
  Calendar as CalendarIcon, 
  User as UserIcon, 
  DollarSign, 
  Clock, 
  Briefcase,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Phone,
  MessageCircle,
  AlertOctagon,
  Camera,
  Image as ImageIcon,
  CheckCircle,
  Star
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Store } from '../lib/store';
import { Booking, User as UserType } from '../types';
import { Badge } from './ui/common';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths 
} from 'date-fns';

export const ProviderDashboard: React.FC = () => {
  const { user, t, language, addNotification, refreshUserData } = useAppContext();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<Record<string, UserType>>({});
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [uploadingBooking, setUploadingBooking] = useState<{ id: string, type: 'before' | 'after' } | null>(null);

  const fetchBookings = async () => {
    if (user) {
      const data = await Store.bookings.getByProvider(user.id);
      setBookings(data.sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      
      const uIds = Array.from(new Set(data.filter(b => b.status === 'Confirmed' || b.status === 'Completed' || b.status === 'Pending').map(b => b.userId)));
      const uData: Record<string, UserType> = {};
      for (const uid of uIds) {
        const u = await Store.users.getById(uid);
        if (u) uData[uid] = u;
      }
      setCustomers(uData);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const stats = useMemo(() => {
    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'Pending').length,
      completed: bookings.filter(b => b.status === 'Completed').length,
      earned: bookings.filter(b => b.status === 'Completed').reduce((sum, b) => sum + b.totalCost, 0)
    };
  }, [bookings]);

  const updateBookingStatus = async (booking: Booking, status: any) => {
    const updated = { ...booking, status };
    await Store.bookings.update(updated);
    
    setBookings(prev => prev.map(b => b.id === booking.id ? updated : b));
    
    if (status === 'Completed' && user) {
      const updatedProvider = { 
        ...user, 
        totalBookings: (user.totalBookings || 0) + 1,
        totalEarned: (user.totalEarned || 0) + booking.totalCost
      };
      await Store.users.update(updatedProvider);
      await refreshUserData();
    }

    await addNotification(booking.userId, `Your booking for ${booking.service} has been ${status.toLowerCase()} by ${user?.name}.`, status === 'Cancelled' ? 'error' : 'success');
    showToast(`Booking ${status.toLowerCase()}`, 'info');
  };

  const handlePhotoUpload = async (booking: Booking, type: 'before' | 'after') => {
    const url = prompt(`Enter ${type} photo URL (Simulation):`, type === 'before' ? 'https://picsum.photos/seed/before/800/600' : 'https://picsum.photos/seed/after/800/600');
    if (url) {
      const updated = { ...booking, [type === 'before' ? 'beforePhoto' : 'afterPhoto']: url };
      await Store.bookings.update(updated);
      setBookings(prev => prev.map(b => b.id === booking.id ? updated : b));
      showToast(`${type} photo uploaded!`, 'success');
    }
  };

  const toggleAvailability = async () => {
    if (!user) return;
    const newStatus = user.status === 'Online' ? 'Offline' : 'Online';
    const updated = { ...user, status: newStatus as any };
    await Store.users.update(updated);
    await refreshUserData();
    showToast(`You are now ${newStatus}`, 'info');
  };

  const getStatusAction = (b: Booking) => {
    if (b.status === 'Pending') {
      return (
        <div className="flex gap-2">
          <button onClick={() => updateBookingStatus(b, 'Confirmed')} className="p-2 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all"><CheckCircle2 size={18} /></button>
          <button onClick={() => updateBookingStatus(b, 'Cancelled')} className="p-2 bg-rose-100 text-rose-600 rounded-lg hover:bg-rose-600 hover:text-white transition-all"><XSquare size={18} /></button>
        </div>
      );
    }
    if (b.status === 'Confirmed') {
      return (
        <button 
          onClick={() => updateBookingStatus(b, 'Completed')}
          className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all active:scale-95"
        >
          Mark Complete
        </button>
      );
    }
    return null;
  };

  // Calendar Logic
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getDayBookings = (day: Date) => {
    return bookings.filter(b => isSameDay(new Date(b.date), day) && (b.status === 'Confirmed' || b.status === 'Pending'));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight italic uppercase">{t('providerHub')}</h1>
          <p className="text-slate-500 font-medium italic opacity-80">{t('welcomeBack')}, {user?.name}</p>
          <div className="flex items-center gap-2 text-sm text-slate-400 mt-1 font-bold italic">
             <MapPin size={14} /> {user?.location || 'Location Not Set'}
          </div>
        </div>
        <div className="flex items-center gap-4">
           {!user?.isApproved && (
             <div className="bg-rose-50 text-rose-600 px-4 py-2 rounded-xl border-2 border-rose-200 font-black italic text-xs uppercase animate-pulse flex items-center gap-2">
               <AlertOctagon size={16} /> {t('unverifiedWarning')}
             </div>
           )}
           <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl border-2 transition-all ${user?.status === 'Online' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
              <div className={`w-3 h-3 rounded-full ${user?.status === 'Online' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
              <span className="font-black text-slate-800 uppercase italic tracking-tighter text-xs">{user?.status === 'Online' ? t('online') : t('offline')}</span>
              <button 
                onClick={toggleAvailability}
                className={`ml-2 p-2 rounded-lg transition-colors ${user?.status === 'Online' ? 'bg-emerald-200 text-emerald-700 hover:bg-emerald-300' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
              >
                <Power size={16} />
              </button>
           </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        {[
          { label: t('totalJobs'), value: stats.total, icon: <Briefcase size={20}/>, color: 'blue' },
          { label: t('pendingRequests'), value: stats.pending, icon: <Clock size={20}/>, color: 'amber' },
          { label: t('completed'), value: stats.completed, icon: <CheckCircle2 size={20}/>, color: 'emerald' },
          { label: t('earnings'), value: `₹${stats.earned}`, icon: <DollarSign size={20}/>, color: 'indigo' }
        ].map((item, i) => (
          <div key={i} className={`bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group border-b-4 border-b-${item.color}-600`}>
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${item.color}-500 opacity-[0.03] -translate-y-12 translate-x-12 rounded-full transition-transform group-hover:scale-150`} />
            <div className={`w-12 h-12 rounded-2xl bg-${item.color}-50 text-${item.color}-600 flex items-center justify-center mb-4 shadow-sm`}>
              {item.icon}
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mb-1">{item.label}</p>
            <p className="text-3xl font-black text-slate-800 tracking-tighter">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Calendar View */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col border-b-8 border-b-slate-100">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h3 className="font-black text-slate-800 flex items-center gap-2 italic uppercase tracking-tighter">
              <CalendarIcon size={20} className="text-blue-600" /> {t('myBookingCalendar')}
            </h3>
            <div className="flex items-center gap-4">
              <span className="font-black text-slate-700 italic uppercase tracking-widest text-xs">{format(currentMonth, 'MMMM yyyy')}</span>
              <div className="flex gap-1">
                <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 hover:bg-white rounded-lg transition-colors border border-slate-200"><ChevronLeft size={16}/></button>
                <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-white rounded-lg transition-colors border border-slate-200"><ChevronRight size={16}/></button>
              </div>
            </div>
          </div>
          <div className="grow p-6">
             <div className="grid grid-cols-7 gap-px rounded-3xl overflow-hidden bg-slate-100 border border-slate-100 shadow-inner">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="bg-slate-50 p-3 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest italic">
                    {day}
                  </div>
                ))}
                {days.map((day, idx) => {
                  const dayBookings = getDayBookings(day);
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  return (
                    <div 
                      key={day.toString()} 
                      className={`min-h-[120px] p-2 bg-white flex flex-col gap-1 transition-colors hover:bg-slate-50/50 ${!isCurrentMonth ? 'opacity-20 grayscale' : ''}`}
                    >
                      <span className={`text-[10px] font-black italic ${isSameDay(day, new Date()) ? 'bg-blue-600 text-white w-6 h-6 flex items-center justify-center rounded-lg shadow-lg' : 'text-slate-300'}`}>
                        {format(day, 'd')}
                      </span>
                      <div className="flex flex-col gap-1 overflow-y-auto max-h-[80px] custom-scrollbar">
                        {dayBookings.map(b => (
                          <div 
                            key={b.id} 
                            className={`text-[8px] p-1 rounded font-black uppercase tracking-tighter border-l-2 shadow-sm ${b.isUrgent ? 'bg-rose-50 border-rose-500 text-rose-700 animate-pulse' : b.status === 'Confirmed' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-amber-50 border-amber-500 text-amber-700'}`}
                            title={b.timeSlot}
                          >
                             {b.timeSlot.split(' ')[0]} - {b.id.slice(-4)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
             </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-4 space-y-8">
          {/* Incoming Bookings */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden h-fit border-b-8 border-b-slate-100">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-black text-slate-800 italic uppercase tracking-tighter">{t('pendingRequests')}</h3>
              <Badge variant="warning">{stats.pending}</Badge>
            </div>
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {bookings.filter(b => b.status === 'Pending' || b.status === 'Confirmed').map(b => (
                <div key={b.id} className={`p-6 hover:bg-slate-50 transition-colors ${b.isUrgent ? 'bg-rose-50/30' : ''}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-black text-slate-900 uppercase tracking-tighter">#{b.id.slice(-6)} {b.service}</p>
                        {b.isUrgent && <span className="text-[8px] bg-rose-600 text-white px-1.5 py-0.5 rounded font-black uppercase tracking-widest animate-pulse">SOS</span>}
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 italic">{new Date(b.date).toLocaleDateString()} @ {b.timeSlot}</p>
                    </div>
                    <Badge variant={b.status === 'Pending' ? 'warning' : 'primary'}>{b.status}</Badge>
                  </div>

                  {/* Customer Contact - Visible only after confirmation */}
                  {(b.status === 'Confirmed' || b.status === 'Completed') && customers[b.userId] && (
                     <div className="mb-4 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-2 leading-none">{t('userDashboard')} CONTACT</p>
                        <div className="flex items-center gap-2 font-black text-slate-900 text-sm mb-2 italic">
                           <UserIcon size={14} className="text-blue-600" /> {customers[b.userId].name}
                        </div>
                        <div className="flex gap-2">
                           <a href={`tel:${customers[b.userId].phone}`} className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase hover:bg-blue-600 hover:text-white transition-all">
                              <Phone size={12} /> Call
                           </a>
                           <a href={`https://wa.me/${customers[b.userId].phone?.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-black uppercase hover:bg-emerald-600 hover:text-white transition-all">
                              <MessageCircle size={12} /> WhatsApp
                           </a>
                        </div>
                     </div>
                  )}

                  {/* Proof of Work - Visible after confirmation */}
                  {b.status === 'Confirmed' && (
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      <button 
                        onClick={() => handlePhotoUpload(b, 'before')}
                        className={`flex items-center justify-center gap-2 p-2 rounded-lg text-[10px] font-black uppercase transition-all ${b.beforePhoto ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-600 border border-dashed border-slate-300'}`}
                      >
                         {b.beforePhoto ? <CheckCircle size={12} /> : <Camera size={12} />} Before
                      </button>
                      <button 
                         onClick={() => handlePhotoUpload(b, 'after')}
                         className={`flex items-center justify-center gap-2 p-2 rounded-lg text-[10px] font-black uppercase transition-all ${b.afterPhoto ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-600 border border-dashed border-slate-300'}`}
                      >
                         {b.afterPhoto ? <CheckCircle size={12} /> : <Camera size={12} />} After
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-4">
                    <span className="text-slate-900 font-black text-lg italic">₹{b.totalCost}</span>
                    <div className="flex gap-2">
                       {getStatusAction(b)}
                    </div>
                  </div>
                </div>
              ))}
              {bookings.filter(b => b.status === 'Pending' || b.status === 'Confirmed').length === 0 && (
                <div className="p-12 text-center text-slate-400 italic font-medium uppercase tracking-widest text-[10px]">{language === 'en' ? 'No active requests' : 'कोई सक्रिय अनुरोध नहीं'}</div>
              )}
            </div>
          </div>

          <div className="bg-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden border-b-8 border-b-blue-600">
             <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full -translate-y-12 translate-x-12 blur-2xl" />
             <div className="text-center mb-8 relative z-10">
                <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-slate-800 shadow-xl overflow-hidden group">
                   <UserIcon size={40} className="group-hover:scale-110 transition-transform" />
                </div>
                <h3 className="text-xl font-black italic uppercase tracking-tighter">{user?.name}</h3>
                <p className="text-blue-400 font-black text-[10px] uppercase tracking-widest mt-1 italic">{user?.category} EXPERT</p>
             </div>
             
             <div className="space-y-4 relative z-10">
                <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between shadow-inner">
                   <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest italic">{t('rating')}</span>
                   <div className="flex items-center gap-1 text-amber-400">
                      <span className="font-black text-white text-xl">{user?.rating?.toFixed(1) || '0.0'}</span>
                      <Star size={16} className="fill-amber-400" />
                   </div>
                </div>
                <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between shadow-inner">
                   <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest italic">{t('hourlyPrice')}</span>
                   <span className="text-white font-black text-xl italic uppercase tracking-tighter">₹{user?.hourlyRate}</span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
