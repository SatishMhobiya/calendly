'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import axios from 'axios';
import { useAuth } from '@/app/contexts/AuthContext';
import { Calendar } from '@/app/components/Calendar';
import { Navbar } from '@/app/components/Navbar';
import * as api from '@/app/lib/api';

interface Availability {
  _id: string;
  date: string;
  startTime: string;
  endTime: string;
}

interface BookingLink {
  _id: string;
  linkId: string;
  createdAt: string;
}

interface Booking {
  _id: string;
  bookingLinkId: string;
  date: string;
  time: string;
  bookerName: string;
  bookerEmail: string;
  createdAt: string;
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');

  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [bookingLinks, setBookingLinks] = useState<BookingLink[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const loadLinks = useCallback(async () => {
    try {
      const res = await api.getMyBookingLinks();
      setBookingLinks(res.data);
    } catch {
      // ignore
    }
  }, []);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const res = await api.getMyBookings();
      setBookings(res.data);
    } catch {
      // ignore
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadLinks();
      loadBookings();
    }
  }, [user, loadLinks, loadBookings]);

  const handleSave = async () => {
    if (!selectedDate) {
      setError('Please select a date first.');
      return;
    }
    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await api.createAvailability({
        date: format(selectedDate, 'yyyy-MM-dd'),
        startTime,
        endTime,
      });
      setAvailabilities((prev) =>
        [...prev, res.data].sort(
          (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
        )
      );
      setSelectedDate(null);
      showSuccess('Availability saved successfully!');
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.errors?.[0]?.msg ||
            err.response?.data?.message ||
            'Failed to save availability.'
        );
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAvailability(id);
      setAvailabilities((prev) => prev.filter((a) => a._id !== id));
    } catch {
      // ignore silently
    }
  };

  const handleGenerateLink = async () => {
    setGeneratingLink(true);
    try {
      const res = await api.generateBookingLink();
      setBookingLinks((prev) => [res.data, ...prev]);
    } catch {
      // ignore
    } finally {
      setGeneratingLink(false);
    }
  };

  const copyLink = (linkId: string) => {
    const url = `${window.location.origin}/book/${linkId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(linkId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-xl font-bold text-gray-900">My Availability</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Define the dates and times you&apos;re open for bookings.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
          {/* ── Left: Add availability ───────────────────────────────── */}
          <div className="space-y-5">
            {/* Add availability card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Add availability slot</h2>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm mb-4">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm mb-4">
                  {successMsg}
                </div>
              )}

              <Calendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />

              {selectedDate && (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-xl px-4 py-2.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        Start time
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1.5">
                        End time
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? 'Saving…' : 'Save availability'}
                  </button>
                </div>
              )}

              {!selectedDate && (
                <p className="text-sm text-gray-400 mt-4 text-center">
                  Pick a date above to set your available hours.
                </p>
              )}
            </div>

            {/* Booking links card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Booking links</h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Share a link so others can book time with you.
                  </p>
                </div>
                <button
                  onClick={handleGenerateLink}
                  disabled={generatingLink}
                  className="flex items-center gap-1.5 text-sm bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 font-semibold whitespace-nowrap"
                >
                  {generatingLink ? (
                    'Generating…'
                  ) : (
                    <>
                      <span className="text-base leading-none">+</span> Generate link
                    </>
                  )}
                </button>
              </div>

              {bookingLinks.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl">
                  <p className="text-sm text-gray-400">No booking links yet.</p>
                  <p className="text-xs text-gray-300 mt-1">Click &quot;Generate link&quot; to create one.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {bookingLinks.map((link) => (
                    <div
                      key={link._id}
                      className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 group"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-400 mb-0.5">Booking link</p>
                        <p className="text-sm font-mono text-gray-700 truncate">
                          /book/{link.linkId}
                        </p>
                      </div>
                      <button
                        onClick={() => copyLink(link.linkId)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                          copiedId === link.linkId
                            ? 'bg-green-100 text-green-700'
                            : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                        }`}
                      >
                        {copiedId === link.linkId ? '✓ Copied' : 'Copy link'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Right: Saved availability list ───────────────────────── */}
          <div>
            <div className="bg-white rounded-2xl border border-gray-200 p-6 lg:sticky lg:top-20">
              <h2 className="text-sm font-semibold text-gray-900 mb-4">Saved slots</h2>

              {availabilities.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-4xl mb-3 opacity-30">📅</div>
                  <p className="text-sm text-gray-400">No slots added yet.</p>
                  <p className="text-xs text-gray-300 mt-1">
                    Select a date and save to see them here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {availabilities.map((avail) => (
                    <div
                      key={avail._id}
                      className="flex items-start justify-between gap-2 bg-blue-50/70 rounded-xl px-4 py-3 group"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {format(parseISO(avail.date), 'EEE, MMM d, yyyy')}
                        </p>
                        <p className="text-xs text-blue-600 mt-0.5">
                          {formatTime(avail.startTime)} – {formatTime(avail.endTime)}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">30-min slots</p>
                      </div>
                      <button
                        onClick={() => handleDelete(avail._id)}
                        className="text-gray-300 hover:text-red-400 transition-colors text-xl leading-none mt-0.5 opacity-0 group-hover:opacity-100"
                        aria-label="Delete"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Bookings received ────────────────────────────────────── */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Bookings received</h2>
              <p className="text-gray-400 text-sm mt-0.5">
                All meetings booked through your links.
              </p>
            </div>
            <button
              onClick={loadBookings}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>

          {bookingsLoading ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-10 flex justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
              <div className="text-4xl mb-3 opacity-20">📬</div>
              <p className="text-sm text-gray-400 font-medium">No bookings yet.</p>
              <p className="text-xs text-gray-300 mt-1">
                Share a booking link and bookings will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              {/* Table header */}
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <span>Date</span>
                <span>Time</span>
                <span>Name</span>
                <span>Email</span>
                <span>Link</span>
              </div>

              <div className="divide-y divide-gray-50">
                {bookings.map((booking) => (
                  <div
                    key={booking._id}
                    className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3.5 items-center hover:bg-blue-50/30 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-900">
                      {format(parseISO(booking.date), 'EEE, MMM d, yyyy')}
                    </span>
                    <span className="text-sm text-blue-600 font-semibold">
                      {formatTime(booking.time)}
                    </span>
                    <span className="text-sm text-gray-700 truncate">{booking.bookerName}</span>
                    <span className="text-sm text-gray-500 truncate">{booking.bookerEmail}</span>
                    <span
                      className="text-xs font-mono text-gray-400 bg-gray-100 rounded-lg px-2 py-1 truncate max-w-[130px]"
                      title={`/book/${booking.bookingLinkId}`}
                    >
                      …{booking.bookingLinkId.slice(-8)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
                <p className="text-xs text-gray-400">
                  {bookings.length} booking{bookings.length !== 1 ? 's' : ''} total
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
