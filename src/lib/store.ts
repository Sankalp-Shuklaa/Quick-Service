import { User, Booking, Review, Notification } from '../types';

const BASE_URL = '/api';

export const hashPassword = (password: string) => btoa(password + '_qs_salt');

export const Store = {
  users: {
    getAll: async () => {
      const res = await fetch(`${BASE_URL}/users`);
      const data = await res.json();
      return data.map((u: any) => ({
        ...u,
        isApproved: Boolean(u.isApproved)
      }));
    },
    getById: async (id: string) => {
      const users: User[] = await Store.users.getAll();
      return users.find(u => u.id === id);
    },
    getByEmail: async (email: string) => {
      const users: User[] = await Store.users.getAll();
      return users.find(u => u.email === email);
    },
    update: async (user: User) => {
      await fetch(`${BASE_URL}/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
    },
    add: async (user: User) => {
      await fetch(`${BASE_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
    },
    approve: async (id: string) => {
      await fetch(`${BASE_URL}/users/${id}/approve`, {
        method: 'POST'
      });
    },
    decline: async (id: string, reason: string) => {
      await fetch(`${BASE_URL}/users/${id}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
    }
  },
  bookings: {
    getAll: async () => {
      const res = await fetch(`${BASE_URL}/bookings`);
      return res.json();
    },
    getByUser: async (userId: string) => {
      const bookings: Booking[] = await Store.bookings.getAll();
      return bookings.filter(b => b.userId === userId);
    },
    getByProvider: async (providerId: string) => {
      const bookings: Booking[] = await Store.bookings.getAll();
      return bookings.filter(b => b.providerId === providerId);
    },
    add: async (booking: Booking) => {
      await fetch(`${BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
    },
    update: async (booking: Booking) => {
      await fetch(`${BASE_URL}/bookings/${booking.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking)
      });
    },
    sos: async (data: { userId: string, userName: string, location: string }) => {
      const res = await fetch(`${BASE_URL}/bookings/sos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('SOS booking failed');
      return res.json();
    }
  },
  reviews: {
    getByProvider: async (providerId: string) => {
      const res = await fetch(`${BASE_URL}/reviews/${providerId}`);
      return res.json();
    },
    add: async (review: Review) => {
      await fetch(`${BASE_URL}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(review)
      });
    }
  },
  notifications: {
    getAll: async (userId: string) => {
      const res = await fetch(`${BASE_URL}/notifications/${userId}`);
      return res.json();
    },
    add: async (notif: Notification) => {
      await fetch(`${BASE_URL}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notif)
      });
    },
    markAllRead: async (userId: string) => {
      await fetch(`${BASE_URL}/notifications/read-all/${userId}`, {
        method: 'PUT'
      });
    }
  },
  categories: {
    getAll: () => ['Plumber', 'Electrician', 'Carpenter', 'Cleaner', 'Painter', 'AC Repair']
  }
};
