import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, User, LogOut, Menu, X, ChevronRight, Languages } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Badge } from './ui/common';

export const Navbar: React.FC<{ onViewChange: (view: string) => void }> = ({ onViewChange }) => {
  const { user, logout, notifications, unreadCount, markAllRead, language, setLanguage, t } = useAppContext();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const handleLogout = () => {
    logout();
    onViewChange('home');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <a 
          href="#" 
          onClick={(e) => { e.preventDefault(); onViewChange('home'); }}
          className="text-2xl font-bold bg-gradient-to-r from-blue-700 to-blue-500 bg-clip-text text-transparent flex items-center gap-1"
        >
          QuickService
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          <button onClick={() => onViewChange('home')} className="text-slate-600 hover:text-blue-600 font-medium">{t('heroTitle').length > 0 ? "Home" : "Home"}</button>
          
          <div className="flex items-center gap-2 border-l border-slate-200 pl-4 h-6">
            <button 
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-2 px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-full text-xs font-bold text-slate-600 transition-colors"
            >
              <Languages size={14} />
              {language === 'en' ? 'हिन्दी' : 'English'}
            </button>
          </div>
          {!user ? (
            <>
              <button onClick={() => onViewChange('login')} className="text-slate-600 hover:text-blue-600 font-medium">Login</button>
              <button 
                onClick={() => onViewChange('register')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-full font-semibold transition-all shadow-md active:scale-95"
              >
                Get Started
              </button>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <div className="relative">
                <button 
                  onClick={() => setShowNotifs(!showNotifs)}
                  className="p-2 rounded-full hover:bg-slate-100 relative text-slate-600 transition-colors"
                >
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>
                
                <AnimatePresence>
                  {showNotifs && (
                    <>
                      <div className="fixed inset-0" onClick={() => setShowNotifs(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
                      >
                        <div className="p-4 border-bottom border-slate-100 flex items-center justify-between bg-slate-50">
                          <h3 className="font-bold text-slate-800">Notifications</h3>
                          {unreadCount > 0 && (
                            <button 
                              onClick={markAllRead}
                              className="text-xs text-blue-600 hover:underline font-medium"
                            >
                              Mark all as read
                            </button>
                          )}
                        </div>
                        <div className="max-h-96 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                              <Bell className="mx-auto mb-2 opacity-20" size={32} />
                              <p className="text-sm">No notifications yet</p>
                            </div>
                          ) : (
                            notifications.slice(0, 10).map(n => (
                              <div key={n.id} className={`p-4 border-bottom border-slate-50 hover:bg-slate-50 flex gap-3 ${!n.read ? 'bg-blue-50/30' : ''}`}>
                                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.read ? 'bg-blue-500' : 'bg-transparent'}`} />
                                <div>
                                  <p className="text-sm text-slate-700 leading-tight">{n.message}</p>
                                  <span className="text-[10px] text-slate-400 mt-1 block">
                                    {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-3 pl-4 border-left border-slate-200">
                <div className="text-right hidden lg:block">
                  <p className="text-sm font-bold text-slate-800 leading-tight">{user.name}</p>
                  <Badge variant="primary">{user.role}</Badge>
                </div>
                <div className="relative group">
                  <button onClick={() => onViewChange(`${user.role}-dashboard`)} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-blue-600 hover:bg-blue-50 transition-colors">
                    <User size={20} />
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-slate-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                    <button 
                      onClick={() => onViewChange(`${user.role}-dashboard`)} 
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 text-sm text-slate-700"
                    >
                      <User size={16} /> My Dashboard
                    </button>
                    <button 
                      onClick={handleLogout} 
                      className="w-full text-left px-4 py-2 hover:bg-rose-50 flex items-center gap-2 text-sm text-rose-600"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button 
          className="md:hidden p-2 text-slate-600"
          onClick={() => setShowMobileMenu(!showMobileMenu)}
        >
          {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-white border-top border-slate-100 overflow-hidden"
          >
            <div className="p-4 flex flex-col gap-4">
              {user && (
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-2">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <User size={20} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{user.name}</p>
                    <Badge variant="primary">{user.role}</Badge>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between p-2">
                <span className="text-slate-500 font-medium text-sm">Language / भाषा</span>
                <button 
                  onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold"
                >
                  <Languages size={14} />
                  {language === 'en' ? 'हिन्दी (Hindi)' : 'English'}
                </button>
              </div>
              <button 
                onClick={() => { onViewChange('home'); setShowMobileMenu(false); }}
                className="flex items-center justify-between p-2 text-slate-700 font-medium"
              >
                Home <ChevronRight size={16} />
              </button>
              {user ? (
                <>
                  <button 
                    onClick={() => { onViewChange(`${user.role}-dashboard`); setShowMobileMenu(false); }}
                    className="flex items-center justify-between p-2 text-slate-700 font-medium"
                  >
                    Dashboard <ChevronRight size={16} />
                  </button>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center justify-between p-2 text-rose-600 font-medium"
                  >
                    Logout <LogOut size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => { onViewChange('login'); setShowMobileMenu(false); }}
                    className="flex items-center justify-between p-2 text-slate-700 font-medium"
                  >
                    Login <ChevronRight size={16} />
                  </button>
                  <button 
                    onClick={() => { onViewChange('register'); setShowMobileMenu(false); }}
                    className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold mt-2"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
