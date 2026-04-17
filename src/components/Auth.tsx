import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, User as UserIcon, Phone, Briefcase, GraduationCap, ArrowRight, MapPin } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Store, hashPassword } from '../lib/store';
import { UserRole } from '../types';

export const Login: React.FC<{ onSwitchAction: () => void, onSuccess: (role: string) => void }> = ({ onSwitchAction, onSuccess }) => {
  const { login } = useAppContext();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const success = await login(email, hashPassword(password));
      if (success) {
        showToast('Login successful! Welcome back.', 'success');
        const user = await Store.users.getByEmail(email);
        onSuccess(user?.role || 'user');
      } else {
        showToast('Invalid email or password.', 'error');
      }
    } catch (err) {
      showToast('Login failed. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white p-8 rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-slate-900">Welcome Back</h2>
          <p className="text-slate-500 font-medium">Please enter your details to login</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="name@example.com"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="password" required value={password} onChange={e => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="••••••••"
              />
            </div>
          </div>
          <button 
            type="submit" disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Sign In'}
          </button>
        </form>
        <div className="mt-8 pt-8 border-t border-slate-100 text-center">
          <p className="text-slate-500 font-medium italic">Don't have an account?</p>
          <button onClick={onSwitchAction} className="text-blue-600 font-bold hover:underline mt-1">Create Account</button>
        </div>
      </motion.div>
    </div>
  );
};

export const Register: React.FC<{ onSwitchAction: () => void, onSuccess: () => void }> = ({ onSwitchAction, onSuccess }) => {
  const { showToast } = useToast();
  const [role, setRole] = useState<UserRole>('user');
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', phone: '', category: 'Plumber', experience: '1', location: '',
    aadharNumber: ''
  });
  const [photos, setPhotos] = useState({ passportPhoto: '', aadharPhoto: '' });
  const [loading, setLoading] = useState(false);

  const categories = Store.categories.getAll();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'passportPhoto' | 'aadharPhoto') => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast('Image too large. Please upload less than 2MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => ({ ...prev, [field]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const users = await Store.users.getAll();
      if (users.find(u => u.email === formData.email)) {
        showToast('Email already registered.', 'error');
        setLoading(false);
        return;
      }

      if (role === 'provider' && (!photos.passportPhoto || !photos.aadharPhoto || !formData.aadharNumber)) {
        showToast('All verification details are required for providers.', 'error');
        setLoading(false);
        return;
      }

      const newUser: any = {
        id: 'u' + Date.now(),
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        location: formData.location,
        passwordHash: hashPassword(formData.password),
        role,
        createdAt: new Date().toISOString(),
        isApproved: role !== 'provider' // Admin and Users are auto-approved for simplicity
      };

      if (role === 'provider') {
        newUser.category = formData.category;
        newUser.experience = parseInt(formData.experience);
        newUser.rating = 0;
        newUser.hourlyRate = 500; // INR
        newUser.status = 'Online';
        newUser.totalBookings = 0;
        newUser.totalEarned = 0;
        newUser.aadharNumber = formData.aadharNumber;
        newUser.passportPhoto = photos.passportPhoto;
        newUser.aadharPhoto = photos.aadharPhoto;
      }

      await Store.users.add(newUser);
      if (role === 'provider') {
        showToast('Registration successful! Please wait for admin approval.', 'success');
      } else {
        showToast('Account created successfully!', 'success');
      }
      onSuccess();
    } catch (err) {
      showToast('Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-4 py-12">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white p-8 rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl"
      >
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-slate-900">Create Account</h2>
          <p className="text-slate-500 font-medium">Join QuickService and start getting things done</p>
        </div>

        <div className="flex bg-slate-50 p-1.5 rounded-2xl mb-8">
          {(['user', 'provider', 'admin'] as UserRole[]).map(r => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`flex-1 py-3 rounded-xl font-bold transition-all text-sm uppercase tracking-wide ${role === r ? 'bg-white text-blue-600 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-5">
           <div className="col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Full Name</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="John Doe"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="name@example.com"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="tel" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="+91 99999 00000"
              />
            </div>
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Desired Location (Area/City)</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" required value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="South Delhi, Mumbai, etc."
              />
            </div>
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                placeholder="••••••••"
              />
            </div>
          </div>

          {role === 'provider' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="grid md:grid-cols-2 gap-5 col-span-2 mt-4 pt-6 border-t border-slate-100">
               <div className="col-span-2 font-bold text-blue-600 flex items-center gap-2 mb-2">
                 <Briefcase size={18} /> Professional Details
               </div>
               <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Service Category</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <select 
                    value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium appearance-none"
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Experience (Years)</label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input 
                    type="number" min="0" value={formData.experience} onChange={e => setFormData({...formData, experience: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                    placeholder="5"
                  />
                </div>
              </div>

              <div className="col-span-2 mt-4 pt-4 border-t border-slate-50">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Identity Verification</p>
                 <div className="grid md:grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-bold text-slate-700 mb-2">Aadhar Number</label>
                      <input 
                        type="text" required maxLength={12} minLength={12}
                        value={formData.aadharNumber} onChange={e => setFormData({...formData, aadharNumber: e.target.value.replace(/\D/g, '')})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-blue-500 outline-none transition-all font-medium"
                        placeholder="12-digit Aadhar Number"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Passport Photo</label>
                      <input 
                        type="file" accept="image/*" required 
                        onChange={e => handleFileChange(e, 'passportPhoto')}
                        className="text-xs text-slate-500 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-blue-50 file:text-blue-700"
                      />
                      {photos.passportPhoto && <span className="text-[10px] text-emerald-600 font-bold">Uploaded ✓</span>}
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Aadhar Front Photo</label>
                      <input 
                        type="file" accept="image/*" required 
                        onChange={e => handleFileChange(e, 'aadharPhoto')}
                        className="text-xs text-slate-500 file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-blue-50 file:text-blue-700"
                      />
                      {photos.aadharPhoto && <span className="text-[10px] text-emerald-600 font-bold">Uploaded ✓</span>}
                    </div>
                 </div>
              </div>
            </motion.div>
          )}

          <div className="col-span-2 mt-8">
            <button 
              type="submit" disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Sign Up Now <ArrowRight size={20} /></>}
            </button>
          </div>
        </form>

        <div className="mt-8 pt-8 border-t border-slate-100 text-center">
          <p className="text-slate-500 font-medium italic">Already have an account?</p>
          <button onClick={onSwitchAction} className="text-blue-600 font-bold hover:underline mt-1">Sign In</button>
        </div>
      </motion.div>
    </div>
  );
};
