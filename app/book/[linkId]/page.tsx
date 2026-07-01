'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { format } from 'date-fns';
import axios from 'axios';
import { Calendar } from '@/app/components/Calendar';
import * as api from '@/app/lib/api';

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

type Step = 'select-date' | 'select-time' | 'fill-form' | 'confirmed';

export default function BookingPage() {
  const { linkId } = useParams<{ linkId: string }>();

  const [pageLoading, setPageLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [bookerName, setBookerName] = useState('');
  const [bookerEmail, setBookerEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [booking, setBooking] = useState(false);

  const [step, setStep] = useState<Step>('select-date');

  // Load booking link info on mount
  useEffect(() => {
    api
      .getBookingLinkInfo(linkId)
      .then((res) => {
        setAvailableDates(res.data.availableDates);
      })
      .catch((err) => {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setNotFound(true);
        }
      })
      .finally(() => setPageLoading(false));
  }, [linkId]);

  const handleDateSelect = async (date: Date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setSlots([]);
    setStep('select-time');
    setSlotsLoading(true);
    try {
      const res = await api.getAvailableSlots(linkId, format(date, 'yyyy-MM-dd'));
      setSlots(res.data.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleSlotSelect = (slot: string) => {
    setSelectedSlot(slot);
    setStep('fill-form');
    setFormError('');
  };

  const handleBook = async () => {
    if (!selectedDate || !selectedSlot) return;
    if (!bookerName.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!bookerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bookerEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setBooking(true);
    setFormError('');
    try {
      await api.createBooking(linkId, {
        date: format(selectedDate, 'yyyy-MM-dd'),
        time: selectedSlot,
        bookerName: bookerName.trim(),
        bookerEmail: bookerEmail.trim(),
      });
      setStep('confirmed');
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setFormError(
          err.response?.data?.errors?.[0]?.msg ||
            err.response?.data?.message ||
            'Booking failed. Please try again.'
        );
      } else {
        setFormError('An unexpected error occurred.');
      }
    } finally {
      setBooking(false);
    }
  };

  // ── Loading state ─────────────────────────────────────────────────────────
  if (pageLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  // ── 404 ───────────────────────────────────────────────────────────────────
  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 text-center">
        <div className="w-20 h-20 rounded-2xl bg-red-100 flex items-center justify-center mb-6 text-4xl">
          🔗
        </div>
        <h1 className="text-5xl font-black text-gray-900 mb-3">404</h1>
        <p className="text-xl font-semibold text-gray-700 mb-2">Link not found</p>
        <p className="text-gray-400 text-sm max-w-xs">
          This booking link doesn&apos;t exist or hasn&apos;t been generated yet.
        </p>
      </div>
    );
  }

  // ── Confirmed ─────────────────────────────────────────────────────────────
  if (step === 'confirmed') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center max-w-md w-full shadow-sm">
          <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">You&apos;re booked!</h2>
          <p className="text-gray-500 mb-1">
            <span className="font-semibold text-gray-700">{format(selectedDate!, 'EEEE, MMMM d, yyyy')}</span>
          </p>
          <p className="text-blue-600 font-semibold text-lg mb-4">
            {formatTime(selectedSlot!)}
          </p>
          <p className="text-sm text-gray-400">
            Booking confirmed for <span className="font-medium text-gray-600">{bookerEmail}</span>.
          </p>
        </div>
      </div>
    );
  }

  // ── Main booking UI ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
            S
          </div>
          <span className="font-bold text-gray-900 text-base">Schedulr</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Schedule a meeting</h1>
          <p className="text-gray-400 text-sm mt-1">30-minute sessions · Pick a time that works for you</p>
        </div>

        {/* Breadcrumb steps */}
        <div className="flex items-center justify-center gap-2 mb-8 text-sm">
          {[
            { label: 'Date', key: 'select-date' },
            { label: 'Time', key: 'select-time' },
            { label: 'Details', key: 'fill-form' },
          ].map(({ label, key }, idx, arr) => {
            const stepOrder: Step[] = ['select-date', 'select-time', 'fill-form'];
            const active = step === key;
            const done = stepOrder.indexOf(step as Step) > stepOrder.indexOf(key as Step);
            return (
              <div key={key} className="flex items-center gap-2">
                <div
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                    active
                      ? 'bg-blue-600 text-white'
                      : done
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {done ? '✓' : idx + 1} {label}
                </div>
                {idx < arr.length - 1 && (
                  <span className="text-gray-300 text-xs">→</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* ── Left: Calendar ───────────────────────────────────────── */}
          <div>
            <Calendar
              selectedDate={selectedDate}
              onSelectDate={handleDateSelect}
              availableDates={availableDates}
            />
            {availableDates.length === 0 && (
              <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <p className="text-sm text-amber-700 font-medium">No available dates</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  This person hasn&apos;t set up any availability yet.
                </p>
              </div>
            )}
          </div>

          {/* ── Right: Slots + Form ──────────────────────────────────── */}
          <div className="space-y-4">
            {!selectedDate && (
              <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                <div className="text-3xl mb-3">←</div>
                <p className="text-gray-500 text-sm">
                  Select an available date from the calendar.
                </p>
              </div>
            )}

            {selectedDate && (
              <>
                {/* Time slots panel */}
                <div className="bg-white rounded-2xl border border-gray-200 p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">
                    {format(selectedDate, 'EEEE, MMMM d')}
                  </h3>
                  <p className="text-xs text-gray-400 mb-4">Select a time slot below</p>

                  {slotsLoading ? (
                    <div className="flex justify-center py-6">
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent" />
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="text-center py-6 bg-gray-50 rounded-xl">
                      <p className="text-sm text-gray-400">
                        No available slots for this date.
                      </p>
                      <p className="text-xs text-gray-300 mt-1">All slots may be booked.</p>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot}
                          onClick={() => handleSlotSelect(slot)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                            selectedSlot === slot
                              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                              : 'bg-white text-blue-700 border-blue-200 hover:border-blue-400 hover:bg-blue-50'
                          }`}
                        >
                          {formatTime(slot)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Booking form */}
                {selectedSlot && (
                  <div className="bg-white rounded-2xl border border-gray-200 p-5">
                    <div className="flex items-center gap-2 mb-5">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      <p className="text-sm font-semibold text-gray-900">
                        {format(selectedDate, 'MMM d')} at{' '}
                        <span className="text-blue-600">{formatTime(selectedSlot)}</span>
                      </p>
                    </div>

                    {formError && (
                      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm mb-4">
                        {formError}
                      </div>
                    )}

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                          Your name
                        </label>
                        <input
                          type="text"
                          value={bookerName}
                          onChange={(e) => setBookerName(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                          placeholder="Jane Smith"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">
                          Email address
                        </label>
                        <input
                          type="email"
                          value={bookerEmail}
                          onChange={(e) => setBookerEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                          placeholder="jane@example.com"
                        />
                      </div>
                      <button
                        onClick={handleBook}
                        disabled={booking}
                        className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-1"
                      >
                        {booking
                          ? 'Confirming…'
                          : `Book ${formatTime(selectedSlot)}`}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
