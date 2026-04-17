import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp, 
  Plus, 
  CheckCircle,
  BarChart3,
  PieChart as PieIcon,
  Trash2,
  Ban,
  Activity
} from 'lucide-react';
import { Store } from '../lib/store';
import { User, Booking } from '../types';
import { useToast } from '../context/ToastContext';
import { Badge } from './ui/common';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export const AdminDashboard: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [newCat, setNewCat] = useState('');
  const [viewDocs, setViewDocs] = useState<User | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [isDeclining, setIsDeclining] = useState(false);

  const fetchData = async () => {
    try {
      const [allUsers, allBookings] = await Promise.all([
        Store.users.getAll(),
        Store.bookings.getAll()
      ]);
      setUsers(allUsers);
      setBookings(allBookings);
    } catch (err) {
      showToast('Error fetching admin data', 'error');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const pendingProviders = useMemo(() => 
    users.filter(u => u.role === 'provider' && !u.isApproved),
  [users]);

  const approvedUsers = useMemo(() =>
    users.filter(u => u.role === 'admin' || u.role === 'user' || (u.role === 'provider' && u.isApproved)),
  [users]);

  const stats = useMemo(() => {
    const totalRevenue = bookings.filter(b => b.status === 'Completed').reduce((acc, curr) => acc + curr.totalCost, 0);
    return {
      totalUsers: users.filter(u => u.role === 'user').length,
      totalProviders: users.filter(u => u.role === 'provider' && u.isApproved).length,
      pendingApprovals: pendingProviders.length,
      totalRevenue
    };
  }, [users, bookings, pendingProviders]);

  // ... (rest of useMemo for charts)

  const handleApprove = async (id: string) => {
    try {
      await Store.users.approve(id);
      showToast('Provider verified and approved!', 'success');
      setViewDocs(null);
      fetchData();
    } catch (err) {
      showToast('Approval failed.', 'error');
    }
  };

  const handleDecline = async () => {
    if (!viewDocs || !declineReason) return;
    try {
      await Store.users.decline(viewDocs.id, declineReason);
      showToast('Provider application declined.', 'info');
      setViewDocs(null);
      setDeclineReason('');
      setIsDeclining(false);
      fetchData();
    } catch (err) {
      showToast('Decline failed.', 'error');
    }
  };

  // Chart Data
  const categoriesData = useMemo(() => {
    const counts: Record<string, number> = {};
    bookings.forEach(b => {
      counts[b.service] = (counts[b.service] || 0) + 1;
    });
    return {
      labels: Object.keys(counts),
      datasets: [{
        label: 'Bookings',
        data: Object.values(counts),
        backgroundColor: '#3B82F6',
        borderRadius: 8,
      }]
    };
  }, [bookings]);

  const statusData = useMemo(() => {
    const counts = { Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 };
    bookings.forEach(b => {
      if (counts.hasOwnProperty(b.status)) {
        counts[b.status as keyof typeof counts]++;
      }
    });
    return {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: ['#F59E0B', '#3B82F6', '#10B981', '#EF4444'],
      }]
    };
  }, [bookings]);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCat) {
      showToast(`Category "${newCat}" added (Simulated)`, 'success');
      setNewCat('');
    }
  };

  const deleteUser = async (id: string) => {
    // Simulated deletion
    setUsers(prev => prev.filter(u => u.id !== id));
    showToast('User removed from current view.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            Admin Panel
          </h1>
          <p className="text-slate-500 font-medium italic">Monitor and manage the QuickService ecosystem</p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {[
          { label: 'Total Users', value: stats.totalUsers, icon: <Users size={20}/>, color: 'blue' },
          { label: 'Verified Providers', value: stats.totalProviders, icon: <Briefcase size={20}/>, color: 'indigo' },
          { label: 'Pending Approvals', value: stats.pendingApprovals, icon: <CheckCircle size={20}/>, color: stats.pendingApprovals > 0 ? 'rose' : 'emerald' },
          { label: 'Total Revenue', value: `₹${stats.totalRevenue}`, icon: <DollarSign size={20}/>, color: 'amber' }
        ].map((item, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
            <div className={`w-12 h-12 rounded-2xl bg-${item.color}-50 text-${item.color}-600 flex items-center justify-center mb-4`}>
              {item.icon}
            </div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
            <p className="text-3xl font-black text-slate-800 tracking-tight">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Pending Approvals Section */}
      {pendingProviders.length > 0 && (
        <div className="mb-12 bg-white rounded-3xl border-2 border-rose-100 shadow-xl overflow-hidden">
          <div className="p-6 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
             <div>
               <h3 className="text-xl font-black text-rose-900 flex items-center gap-2 uppercase tracking-tight">
                 <Activity size={24} /> Awaiting Verification
               </h3>
               <p className="text-rose-600 text-xs font-bold mt-1 uppercase tracking-widest">Action Required</p>
             </div>
             <Badge variant="error">{pendingProviders.length} Pending</Badge>
          </div>
          <div className="overflow-x-auto">
             <table className="w-full text-left">
               <thead className="bg-rose-50/30 text-[10px] font-black uppercase text-rose-400 tracking-widest">
                  <tr>
                    <th className="px-6 py-4">Provider Details</th>
                    <th className="px-6 py-4">Verification Info</th>
                    <th className="px-6 py-4 text-right">Documents</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-rose-50 font-medium">
                 {pendingProviders.map(p => (
                   <tr key={p.id}>
                     <td className="px-6 py-6 font-bold text-slate-800">
                        {p.name}
                        <p className="text-xs text-slate-400 font-normal">{p.category} • {p.experience} Years Exp</p>
                     </td>
                     <td className="px-6 py-6 text-sm">
                        <div className="text-slate-600 font-bold">Aadhar: {p.aadharNumber}</div>
                        <div className="text-slate-400 italic text-xs mt-1">{p.location}</div>
                     </td>
                     <td className="px-6 py-6 text-right">
                        <button 
                          onClick={() => setViewDocs(p)}
                          className="bg-black text-white px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg active:scale-95"
                        >
                          Check Docs
                        </button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-8 mb-12">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
           <div className="flex items-center gap-2 mb-8 border-b border-slate-100 pb-4">
              <BarChart3 className="text-blue-600" size={20} />
              <h3 className="font-bold text-slate-800">Job Distribution</h3>
           </div>
           <div className="h-[300px]">
             <Bar data={categoriesData} options={{ maintainAspectRatio: false }} />
           </div>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center">
           <div className="flex items-center gap-2 mb-8 border-b border-slate-100 pb-4 w-full">
              <PieIcon className="text-blue-600" size={20} />
              <h3 className="font-bold text-slate-800">Booking Status</h3>
           </div>
           <div className="h-[300px] w-full max-w-[300px]">
             <Doughnut data={statusData} options={{ maintainAspectRatio: false }} />
           </div>
        </div>
      </div>

      {/* Management Sections */}
      <div className="grid lg:grid-cols-12 gap-8">
        {/* User Management */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-800">User Management</h3>
            <Badge variant="primary">{users.length}</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Joined</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        <Badge variant={u.role === 'admin' ? 'secondary' : u.role === 'provider' ? 'primary' : 'secondary'}>{u.role}</Badge>
                        {u.role === 'provider' && (
                          <span className={`${u.isApproved ? 'text-emerald-600' : u.declineReason ? 'text-rose-600' : 'text-amber-500'} text-[9px] font-black uppercase tracking-tighter`}>
                             {u.isApproved ? '● Verified' : u.declineReason ? '● Declined' : '● Pending'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="p-2 text-slate-400 hover:text-amber-600 transition-colors" title="Suspend"><Ban size={18} /></button>
                        <button 
                          onClick={() => deleteUser(u.id)}
                          className={`p-2 transition-colors ${u.id === 'admin' ? 'invisible' : 'text-slate-400 hover:text-rose-600'}`} 
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Category */}
        <div className="lg:col-span-4 space-y-8">
           <div className="bg-slate-900 rounded-3xl p-8 text-white shadow-xl h-fit">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2 italic">
                <Plus className="text-blue-400" /> New Category
              </h3>
              <form onSubmit={handleAddCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Category Name</label>
                  <input 
                    type="text" required value={newCat} onChange={e => setNewCat(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-500"
                    placeholder="Ex: CCTV"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                >
                  Confirm Addition
                </button>
              </form>
           </div>
        </div>
      </div>

      {/* Verification Modal */}
      {viewDocs && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => { setViewDocs(null); setIsDeclining(false); }}
          />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 overflow-hidden max-h-[90vh] flex flex-col"
          >
             <h3 className="text-xl font-black text-slate-900 mb-4 uppercase italic tracking-tight flex-shrink-0">Verify Identity</h3>
             
             <div className="overflow-y-auto flex-1 pr-2 custom-scrollbar">
               <div className="grid grid-cols-2 gap-4 mb-6">
                 <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1 px-1">Passport Photo</label>
                    <div className="aspect-[3/4] bg-slate-50 rounded-xl border border-slate-100 overflow-hidden">
                      <img src={viewDocs.passportPhoto} className="w-full h-full object-cover" alt="PassportPhoto" referrerPolicy="no-referrer" />
                    </div>
                 </div>
                 <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1 px-1">Aadhar Card</label>
                    <div className="aspect-[3/4] bg-slate-50 rounded-xl border border-slate-100 overflow-hidden">
                      <img src={viewDocs.aadharPhoto} className="w-full h-full object-cover" alt="AadharPhoto" referrerPolicy="no-referrer" />
                    </div>
                 </div>
               </div>

               <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                  <div className="flex items-center justify-between mb-1">
                     <p className="text-[10px] font-black uppercase text-slate-400">Full Name</p>
                     <p className="text-sm font-bold text-slate-800">{viewDocs.name}</p>
                  </div>
                  <div className="flex items-center justify-between">
                     <p className="text-[10px] font-black uppercase text-slate-400">Aadhar</p>
                     <p className="text-sm font-mono text-blue-600 font-bold tracking-widest">{viewDocs.aadharNumber}</p>
                  </div>
               </div>

               {isDeclining && (
                  <div className="mb-6 animate-in slide-in-from-bottom-2 duration-200">
                    <label className="block text-xs font-bold text-rose-600 mb-1">Reason for Declining</label>
                    <textarea 
                      required
                      value={declineReason}
                      onChange={e => setDeclineReason(e.target.value)}
                      className="w-full bg-rose-50 border border-rose-100 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-rose-500 transition-all placeholder:text-rose-300"
                      placeholder="Explain why the documents were rejected..."
                      rows={3}
                    />
                  </div>
               )}
             </div>

             <div className="mt-6 flex flex-col gap-3 flex-shrink-0 pt-4 border-t border-slate-100">
                {!isDeclining ? (
                  <>
                    <button 
                      onClick={() => handleApprove(viewDocs.id)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                      Approve Provider
                    </button>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setIsDeclining(true)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-600 py-3 rounded-xl font-bold transition-all"
                      >
                        Decline
                      </button>
                      <button 
                        onClick={() => setViewDocs(null)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-xl font-bold transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={handleDecline}
                      disabled={!declineReason}
                      className="bg-rose-600 hover:bg-rose-700 text-white py-3 rounded-xl font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50"
                    >
                      Confirm Decline
                    </button>
                    <button 
                      onClick={() => { setIsDeclining(false); setDeclineReason(''); }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-xl font-bold transition-all"
                    >
                      Back
                    </button>
                  </div>
                )}
             </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
