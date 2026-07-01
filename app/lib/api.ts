import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register') && !path.startsWith('/book')) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const register = (data: { name: string; email: string; password: string }) =>
  api.post('/auth/register', data);

export const login = (data: { email: string; password: string }) =>
  api.post('/auth/login', data);

export const getMe = () => api.get('/auth/me');

// ── Availability ──────────────────────────────────────────────────────────────
export const getAvailability = () => api.get('/availability');

export const createAvailability = (data: {
  date: string;
  startTime: string;
  endTime: string;
}) => api.post('/availability', data);

export const deleteAvailability = (id: string) => api.delete(`/availability/${id}`);

// ── Booking Links ─────────────────────────────────────────────────────────────
export const generateBookingLink = () => api.post('/booking-links');

export const getMyBookingLinks = () => api.get('/booking-links');

export const getMyBookings = () => api.get('/booking-links/bookings');

// ── Public ────────────────────────────────────────────────────────────────────
export const getBookingLinkInfo = (linkId: string) =>
  api.get(`/public/booking-links/${linkId}`);

export const getAvailableSlots = (linkId: string, date: string) =>
  api.get(`/public/booking-links/${linkId}/slots`, { params: { date } });

export const createBooking = (
  linkId: string,
  data: { date: string; time: string; bookerName: string; bookerEmail: string }
) => api.post(`/public/booking-links/${linkId}/book`, data);

export default api;
