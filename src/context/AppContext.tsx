import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Notification } from '../types';
import { Store, hashPassword } from '../lib/store';
import { Language, translations } from '../lib/i18n';

interface AppContextType {
  user: User | null;
  login: (email: string, passwordHash: string) => Promise<boolean>;
  logout: () => void;
  notifications: Notification[];
  unreadCount: number;
  addNotification: (userId: string, message: string, type: 'success' | 'warning' | 'error' | 'info') => void;
  markAllRead: () => void;
  refreshUserData: () => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations.en) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('qs_lang') as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('qs_lang', lang);
  };

  const t = (key: keyof typeof translations.en): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  const fetchUserData = async (id: string) => {
    const storedUser = await Store.users.getById(id);
    if (storedUser) setUser(storedUser);
    else sessionStorage.removeItem('qs_token');
  };

  useEffect(() => {
    const token = sessionStorage.getItem('qs_token');
    if (token) {
      try {
        const decoded = JSON.parse(atob(token));
        if (decoded.exp > Date.now()) {
          fetchUserData(decoded.id);
        } else {
          sessionStorage.removeItem('qs_token');
        }
      } catch (e) {
        sessionStorage.removeItem('qs_token');
      }
    }
  }, []);

  const fetchNotifs = async () => {
    if (user) {
      const allNotifs = await Store.notifications.getAll(user.id);
      setNotifications(allNotifs);
      setUnreadCount(allNotifs.filter(n => !n.read).length);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifs();
      const interval = setInterval(fetchNotifs, 10000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user]);

  const login = async (email: string, passwordHash: string) => {
    const foundUser = await Store.users.getByEmail(email);
    if (foundUser && foundUser.passwordHash === passwordHash) {
      setUser(foundUser);
      const token = btoa(JSON.stringify({ 
        id: foundUser.id, 
        email: foundUser.email, 
        role: foundUser.role, 
        exp: Date.now() + 3600000 
      }));
      sessionStorage.setItem('qs_token', token);
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('qs_token');
  };

  const addNotification = async (userId: string, message: string, type: 'success' | 'warning' | 'error' | 'info') => {
    const newNotif: Notification = {
      id: 'N' + Date.now(),
      userId,
      message,
      type,
      read: false,
      timestamp: new Date().toISOString()
    };
    await Store.notifications.add(newNotif);
    if (user && user.id === userId) {
      setNotifications(prev => [newNotif, ...prev]);
      setUnreadCount(prev => prev + 1);
    }
  };

  const markAllRead = async () => {
    if (user) {
      await Store.notifications.markAllRead(user.id);
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    }
  };

  const refreshUserData = async () => {
    if (user) await fetchUserData(user.id);
  };

  return (
    <AppContext.Provider value={{ 
      user, login, logout, 
      notifications, unreadCount, 
      addNotification, markAllRead,
      refreshUserData,
      language, setLanguage, t
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within an AppProvider');
  return context;
};
