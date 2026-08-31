/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Calendar, Clock, User, Phone, Sparkles, AlertCircle, Loader2, Send } from 'lucide-react';
import { fetchBooking, confirmBooking } from '../utils/cloudflare';
import { formatSpanishDate } from '../utils/whatsapp';
import { formatCurrency } from '../utils/currency';
import { CONFIG } from '../config/config';
import Logo from '../components/Logo';

interface BookingData {
  id: string;
  nombre: string;
  telefono: string;
  servicio: string;
  precio: number | null;
  fecha: string;
  hora: string;
  confirmed: boolean;
}

function getBookingIdFromHash(): string | null {
  const hash = window.location.hash; // "#confirmar?id=XXXX"
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return null;
  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  return params.get('id');
}

function getClientWhatsAppNumber(booking: BookingData): string | null {
  // The client's phone is saved with its own country code already included
  // (e.g. "+591 78548482" or "+1 8095551234"), chosen via the flag picker at booking time.
  const digits = (booking.telefono || '').replace(/\D/g, '');
  if (digits.length < 10) return null; // too short to be a real phone number with country code
  return digits;
}

function buildClientWhatsAppLink(booking: BookingData): string {
  const phoneWithCountryCode = getClientWhatsAppNumber(booking) || '';

  const lines = [
    `¡Hola ${booking.nombre}! ✨`,
    `Tu cita con ${CONFIG.nombreNegocio} ha sido *confirmada*.`,
    '',
    `💅 Servicio: ${booking.servicio}`,
    `📅 Fecha: ${formatSpanishDate(booking.fecha)}`,
    `🕐 Hora: ${booking.hora}`,
  ];
  if (booking.precio !== null) {
    lines.push(`💰 Precio: ${formatCurrency(booking.precio)}`);
  }
  lines.push('', '¡Gracias por reservar!');

  const message = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${phoneWithCountryCode}?text=${message}`;
}

export default function ConfirmBooking() {
  const [booking, setBooking] = useState<BookingData | null>(null);
  const [status, setStatus] = useState<'loading' | 'found' | 'not-found' | 'confirming' | 'confirmed'>('loading');

  useEffect(() => {
    const id = getBookingIdFromHash();
    if (!id) {
      setStatus('not-found');
      return;
    }
    fetchBooking(id).then((data) => {
      if (data && !data.error) {
        setBooking(data);
        setStatus(data.confirmed ? 'confirmed' : 'found');
      } else {
        setStatus('not-found');
      }
    });
  }, []);

  const handleConfirm = async () => {
    if (!booking) return;
    setStatus('confirming');
    const ok = await confirmBooking(booking.id);
    setStatus(ok ? 'confirmed' : 'found');
    if (!ok) {
      alert('No se pudo confirmar la cita. Intenta de nuevo.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-brand-bg" id="confirm-booking-root">
      <div className="w-full max-w-sm bg-white/50 backdrop-blur-md border border-white/40 rounded-[28px] shadow-premium-lg p-6 sm:p-7 space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo size="sm" />
          <h1 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">Confirmar cita</h1>
        </div>

        {status === 'loading' && (
          <div className="flex flex-col items-center gap-2 py-8 text-brand-dark/60">
            <Loader2 className="w-6 h-6 animate-spin" />
            <p className="text-xs font-sans">Cargando los detalles de la cita...</p>
          </div>
        )}

        {status === 'not-found' && (
          <div className="flex flex-col items-center gap-2 py-8 text-brand-dark/60 text-center">
            <AlertCircle className="w-8 h-8 text-[#f37b9b]" />
            <p className="text-xs font-sans">No se encontró esta cita. Es posible que el enlace haya expirado.</p>
          </div>
        )}

        {booking && (status === 'found' || status === 'confirming' || status === 'confirmed') && (
          <>
            <div className="bg-white/60 rounded-2xl p-4 space-y-3 border border-white/40">
              <div className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-[#f37b9b] shrink-0" />
                <span className="text-sm font-sans text-brand-dark font-medium">{booking.nombre}</span>
              </div>
              {booking.telefono && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#f37b9b] shrink-0" />
                  <span className="text-sm font-sans text-brand-dark">{booking.telefono}</span>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#f37b9b] shrink-0" />
                <span className="text-sm font-sans text-brand-dark">{booking.servicio}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#f37b9b] shrink-0" />
                <span className="text-sm font-sans text-brand-dark">{formatSpanishDate(booking.fecha)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#f37b9b] shrink-0" />
                <span className="text-sm font-sans text-brand-dark">{booking.hora}</span>
              </div>
              {booking.precio !== null && (
                <div className="pt-2 border-t border-white/50 flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-widest font-display font-bold text-brand-dark/40">Precio</span>
                  <span className="font-display font-black text-[#f37b9b]">{formatCurrency(booking.precio)}</span>
                </div>
              )}
            </div>

            {status === 'confirmed' ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-2 py-3 text-center"
              >
                <CheckCircle2 className="w-9 h-9 text-emerald-500" />
                <p className="text-sm font-display font-bold text-brand-dark">¡Cita confirmada!</p>
                <p className="text-[11px] text-brand-dark/60 font-sans">Recibirás una notificación 2 horas antes de la cita.</p>
                {getClientWhatsAppNumber(booking) && (
                  <a
                    href={buildClientWhatsAppLink(booking)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 w-full min-h-[52px] rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-display font-bold text-sm tracking-wide shadow-[0_10px_24px_-5px_rgba(16,185,129,0.4)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.97]"
                  >
                    <Send className="w-4.5 h-4.5" />
                    Avisar a la clienta por WhatsApp
                  </a>
                )}
              </motion.div>
            ) : (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={status === 'confirming'}
                className="w-full min-h-[52px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white font-display font-bold text-sm tracking-wide shadow-[0_10px_24px_-5px_rgba(243,123,155,0.5)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.97] disabled:opacity-60"
              >
                {status === 'confirming' ? (
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4.5 h-4.5" />
                )}
                {status === 'confirming' ? 'Confirmando...' : 'Confirmar cita'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
