export type UserRole = 'user' | 'provider' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
  location?: string;
  category?: string;
  experience?: number;
  rating?: number;
  hourlyRate?: number;
  status?: 'Online' | 'Offline' | 'Busy';
  totalBookings?: number;
  totalEarned?: number;
  aadharNumber?: string;
  passportPhoto?: string;
  aadharPhoto?: string;
  isApproved?: boolean;
  declineReason?: string;
  // New features
  loyaltyPoints?: number;
  tier?: 'Bronze' | 'Silver' | 'Gold';
  language?: 'en' | 'hi';
}

export interface Booking {
  id: string;
  userId: string;
  providerId: string;
  providerName: string;
  service: string;
  date: string;
  timeSlot: string;
  totalCost: number;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  createdAt: string;
  reviewed?: boolean;
  // New features
  isUrgent?: boolean;
  beforePhoto?: string;
  afterPhoto?: string;
  recurringGroupId?: string;
  hours?: number;
  materialsCost?: number;
  isWeekend?: boolean;
  isEmergency?: boolean;
}

export interface Review {
  id: string;
  bookingId: string;
  userId: string;
  providerId: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  type: 'success' | 'warning' | 'error' | 'info';
  read: boolean;
  timestamp: string;
}
