import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Landing } from './components/Landing';
import { Login, Register } from './components/Auth';
import { BookingPage } from './components/BookingPage';
import { UserDashboard } from './components/UserDashboard';
import { ProviderDashboard } from './components/ProviderDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { useAppContext } from './context/AppContext';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const { user } = useAppContext();
  const [currentView, setCurrentView] = useState('home');

  // Simple "Router" Effect
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentView]);

  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <Landing onGetStarted={() => setCurrentView('register')} onSearch={() => setCurrentView('booking')} />;
      case 'login':
        return <Login onSwitchAction={() => setCurrentView('register')} onSuccess={(role) => setCurrentView(`${role}-dashboard`)} />;
      case 'register':
        return <Register onSwitchAction={() => setCurrentView('login')} onSuccess={() => setCurrentView('login')} />;
      case 'booking':
        return <BookingPage onAuthRequired={() => setCurrentView('login')} />;
      case 'user-dashboard':
        return user?.role === 'user' ? <UserDashboard /> : <Landing onGetStarted={() => setCurrentView('register')} onSearch={() => setCurrentView('booking')} />;
      case 'provider-dashboard':
        return user?.role === 'provider' ? <ProviderDashboard /> : <Landing onGetStarted={() => setCurrentView('register')} onSearch={() => setCurrentView('booking')} />;
      case 'admin-dashboard':
        return user?.role === 'admin' ? <AdminDashboard /> : <Landing onGetStarted={() => setCurrentView('register')} onSearch={() => setCurrentView('booking')} />;
      default:
        return <Landing onGetStarted={() => setCurrentView('register')} onSearch={() => setCurrentView('booking')} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Navbar onViewChange={setCurrentView} />
      <main className="relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
