/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, Link2, DollarSign, Images, Share2, CalendarDays, Bell,
  Plus, Trash2, Check, Loader2, ChevronLeft, ChevronRight, Clock, User, Phone, CheckCircle2, Ban, Star, Lock, Eye, EyeOff
} from 'lucide-react';
import { useAssets } from '../context/AssetContext';
import { formatCurrency } from '../utils/currency';
import { formatSpanishDate } from '../utils/whatsapp';
import { enablePushNotifications, sendTestPush, listBookings, cancelBooking, createBooking, confirmBooking, listReviews, deleteReview, Booking, Review } from '../utils/cloudflare';
import { CONFIG } from '../config/config';

type View = 'home' | 'precios' | 'galeria' | 'redes' | 'agenda' | 'notificaciones' | 'resenas' | 'seguridad';

const SITE_URL = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

function BigButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className="flex flex-col items-center justify-center gap-2 p-5 rounded-[22px] bg-white/55 backdrop-blur-md border border-white/40 shadow-premium cursor-pointer active:scale-[0.97] transition-all"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#f37b9b]/15 text-[#f37b9b] flex items-center justify-center">
        {icon}
      </div>
      <span className="font-display font-bold text-sm text-brand-dark text-center">{label}</span>
    </motion.button>
  );
}

function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-3 px-1 mb-5">
      <button
        type="button"
        onClick={onBack}
        className="p-3 rounded-2xl border border-white/30 bg-white/50 text-brand-dark/80 hover:bg-white/80 cursor-pointer active:scale-90 transition-all shrink-0"
      >
        <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
      </button>
      <h2 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">{title}</h2>
    </div>
  );
}

export default function CarlitaPanel() {
  const {
    setIsPreviewMode,
    draftServices, updateDraftServices,
    draftGalleryImages, addDraftGalleryImage, removeDraftGalleryImage,
    draftSocialLinks, updateDraftSocialLinks,
    draftBlockedDates, updateDraftBlockedDates,
    saveChanges, isSaving,
  } = useAssets();

  const [view, setView] = useState<View>('home');
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setIsPreviewMode(true);
    return () => setIsPreviewMode(false);
  }, []);

  const handleSave = async () => {
    const res = await saveChanges();
    if (res.success) {
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } else {
      alert('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    }
  };

  const [copiedReviews, setCopiedReviews] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(`Copia este link manualmente:\n${SITE_URL}`);
    }
  };

  const handleCopyReviewsLink = async () => {
    const reviewsUrl = `${SITE_URL}#resenas`;
    try {
      await navigator.clipboard.writeText(reviewsUrl);
      setCopiedReviews(true);
      setTimeout(() => setCopiedReviews(false), 2000);
    } catch {
      alert(`Copia este link manualmente:\n${reviewsUrl}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-brand-bg px-5 py-6" id="carlita-panel-root">
      <div className="w-full max-w-md space-y-5">
        {/* Header */}
        <div className="flex flex-col items-center gap-1 text-center pt-2 pb-1">
          <h1 className="font-display font-extrabold text-2xl text-brand-dark tracking-tight">Panel de Carlita</h1>
          <p className="text-xs font-sans text-brand-dark/60">Administra tu negocio, fácil y rápido.</p>
        </div>

        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {/* Copy link button */}
              <motion.button
                type="button"
                onClick={handleCopyLink}
                whileTap={{ scale: 0.97 }}
                className="w-full flex items-center justify-center gap-2 min-h-[56px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white font-display font-bold text-sm shadow-[0_10px_24px_-5px_rgba(243,123,155,0.5)] cursor-pointer transition-colors active:scale-[0.97]"
              >
                {copied ? <Check className="w-4.5 h-4.5" /> : <Link2 className="w-4.5 h-4.5" />}
                {copied ? '¡Link copiado!' : 'Copiar link de mi página'}
              </motion.button>

              {/* Copy reviews link button, to send to a client via WhatsApp after her appointment */}
              <motion.button
                type="button"
                onClick={handleCopyReviewsLink}
                whileTap={{ scale: 0.97 }}
                className="w-full flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-white/60 hover:bg-white/80 border border-white/50 text-brand-dark font-display font-bold text-sm cursor-pointer transition-colors active:scale-[0.97]"
              >
                {copiedReviews ? <Check className="w-4 h-4 text-emerald-600" /> : <Star className="w-4 h-4 text-[#f37b9b]" />}
                {copiedReviews ? '¡Link de reseñas copiado!' : 'Copiar link para pedir reseña'}
              </motion.button>

              <div className="grid grid-cols-2 gap-3">
                <BigButton icon={<DollarSign className="w-6 h-6" />} label="Precios y Servicios" onClick={() => setView('precios')} />
                <BigButton icon={<Images className="w-6 h-6" />} label="Galería" onClick={() => setView('galeria')} />
                <BigButton icon={<Share2 className="w-6 h-6" />} label="Redes Sociales" onClick={() => setView('redes')} />
                <BigButton icon={<CalendarDays className="w-6 h-6" />} label="Agenda" onClick={() => setView('agenda')} />
                <BigButton icon={<Star className="w-6 h-6" />} label="Reseñas" onClick={() => setView('resenas')} />
                <BigButton icon={<Bell className="w-6 h-6" />} label="Notificaciones" onClick={() => setView('notificaciones')} />
                <BigButton icon={<Lock className="w-6 h-6" />} label="Seguridad" onClick={() => setView('seguridad')} />
              </div>
            </motion.div>
          )}

          {view === 'precios' && <PreciosView onBack={() => setView('home')} services={draftServices} onChange={updateDraftServices} onSave={handleSave} isSaving={isSaving} />}
          {view === 'galeria' && <GaleriaView onBack={() => setView('home')} images={draftGalleryImages} onAdd={addDraftGalleryImage} onRemove={removeDraftGalleryImage} onSave={handleSave} isSaving={isSaving} />}
          {view === 'redes' && <RedesView onBack={() => setView('home')} links={draftSocialLinks} onChange={updateDraftSocialLinks} onSave={handleSave} isSaving={isSaving} />}
          {view === 'agenda' && (
            <AgendaView
              onBack={() => setView('home')}
              blockedDates={draftBlockedDates}
              onToggleBlocked={async (dates) => {
                updateDraftBlockedDates(dates);
                await saveChanges({ blockedDates: dates });
              }}
            />
          )}
          {view === 'notificaciones' && <NotificacionesView onBack={() => setView('home')} />}
          {view === 'resenas' && <ResenasView onBack={() => setView('home')} />}
          {view === 'seguridad' && <SeguridadView onBack={() => setView('home')} />}
        </AnimatePresence>

        {/* Save toast */}
        <AnimatePresence>
          {savedToast && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-bold z-50"
            >
              <CheckCircle2 className="w-4 h-4" /> Cambios guardados
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ---------- Precios y Servicios ----------

function PreciosView({ onBack, services, onChange, onSave, isSaving }: any) {
  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Precios y Servicios" onBack={onBack} />
      <div className="space-y-2.5 pb-4">
        {services.map((s: any) => (
          <div key={s.id} className="bg-white/55 backdrop-blur-md p-3.5 rounded-2xl border border-white/40 space-y-2">
            <input
              type="text"
              value={s.nombre}
              onChange={(e) => onChange(services.map((x: any) => x.id === s.id ? { ...x, nombre: e.target.value } : x))}
              className="w-full bg-white/70 border border-white/50 rounded-xl px-3 py-2 text-sm font-bold text-brand-dark focus:outline-none focus:border-[#f37b9b]"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-brand-dark/50 font-sans shrink-0">Precio:</span>
              <input
                type="number"
                value={s.precio}
                onChange={(e) => onChange(services.map((x: any) => x.id === s.id ? { ...x, precio: Math.max(0, Number(e.target.value)) } : x))}
                className="flex-1 bg-white/70 border border-white/50 rounded-xl px-3 py-2 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
              />
            </div>
          </div>
        ))}
      </div>
      <SaveBar onSave={onSave} isSaving={isSaving} />
    </motion.div>
  );
}

// ---------- Galería ----------

function GaleriaView({ onBack, images, onAdd, onRemove, onSave, isSaving }: any) {
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) onAdd(ev.target.result as string);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Galería" onBack={onBack} />
      <label className="flex flex-col items-center justify-center gap-2 p-6 mb-4 rounded-[22px] border-2 border-dashed border-[#f37b9b]/40 bg-white/40 cursor-pointer">
        <Plus className="w-6 h-6 text-[#f37b9b]" />
        <span className="text-xs font-bold text-brand-dark">Subir fotos</span>
        <input type="file" accept="image/*" multiple onChange={handleUpload} className="hidden" />
      </label>
      <div className="grid grid-cols-3 gap-2 pb-4">
        {images.map((img: string, i: number) => (
          <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-white/40">
            <img src={img} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onRemove(i)}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
      <SaveBar onSave={onSave} isSaving={isSaving} />
    </motion.div>
  );
}

// ---------- Redes Sociales ----------

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <div className="flex items-center justify-between bg-white/55 backdrop-blur-md border border-white/40 rounded-2xl px-4 py-3">
      <span className="text-xs font-bold text-brand-dark/80 pr-3">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`shrink-0 w-11 h-6 rounded-full relative transition-colors cursor-pointer ${checked ? 'bg-[#f37b9b]' : 'bg-brand-dark/15'}`}
      >
        <span
          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
        />
      </button>
    </div>
  );
}

function RedesView({ onBack, links, onChange, onSave, isSaving }: any) {
  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Redes Sociales" onBack={onBack} />
      <div className="space-y-3 pb-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">TikTok</label>
          <input
            type="url"
            value={links.tiktok || ''}
            onChange={(e) => onChange({ ...links, tiktok: e.target.value })}
            placeholder="https://www.tiktok.com/@tu_usuario"
            className="w-full bg-white/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Instagram</label>
          <input
            type="url"
            value={links.instagram || ''}
            onChange={(e) => onChange({ ...links, instagram: e.target.value })}
            placeholder="https://www.instagram.com/tu_usuario"
            className="w-full bg-white/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
        </div>

        <div className="pt-2 space-y-2.5">
          <p className="text-[10px] font-bold text-brand-dark/40 uppercase tracking-wider px-1">Botones en la página de inicio</p>
          <ToggleRow
            label="Mostrar botones de TikTok e Instagram"
            checked={!links.hideSocial}
            onChange={(val) => onChange({ ...links, hideSocial: !val })}
          />
          <ToggleRow
            label="Mostrar botón de Galería"
            checked={!links.hideGallery}
            onChange={(val) => onChange({ ...links, hideGallery: !val })}
          />
        </div>
      </div>
      <SaveBar onSave={onSave} isSaving={isSaving} />
    </motion.div>
  );
}

// ---------- Agenda ----------

const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WEEK_DAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

function AgendaView({
  onBack,
  blockedDates,
  onToggleBlocked,
}: {
  onBack: () => void;
  blockedDates: string[];
  onToggleBlocked: (dates: string[]) => Promise<void>;
}) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [togglingBlock, setTogglingBlock] = useState(false);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showManualBooking, setShowManualBooking] = useState(false);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelingId(cancelTarget.id);
    const ok = await cancelBooking(cancelTarget.id);
    if (ok) {
      setBookings((prev) => (prev || []).filter((b) => b.id !== cancelTarget.id));

      // The client's phone is saved with its own country code already included
      // (e.g. "+591 78548482" or "+1 8095551234"), chosen via the flag picker at booking time.
      const digits = (cancelTarget.telefono || '').replace(/\D/g, '');
      if (digits.length >= 10) {
        const phone = digits;
        const reasonText = cancelReason.trim();
        const lines = [
          `Hola ${cancelTarget.nombre}, tu cita del ${formatSpanishDate(cancelTarget.fecha)} a las ${cancelTarget.hora} fue *cancelada*.`,
          '',
          reasonText ? `Motivo: ${reasonText}` : '',
          '',
          'Disculpa las molestias. Escríbeme si quieres agendar en otro horario.',
        ].filter((l) => l !== '');
        const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }

      setCancelTarget(null);
      setCancelReason('');
    } else {
      alert('No se pudo cancelar la cita. Intenta de nuevo.');
    }
    setCancelingId(null);
  };

  useEffect(() => {
    listBookings().then(setBookings);
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const bookingsByDate: Record<string, Booking[]> = {};
  (bookings || []).forEach((b) => {
    if (!bookingsByDate[b.fecha]) bookingsByDate[b.fecha] = [];
    bookingsByDate[b.fecha].push(b);
  });

  const dayList = selectedDay ? (bookingsByDate[selectedDay] || []) : [];

  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <div className="flex items-center justify-between mb-5 px-1 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-3 rounded-2xl border border-white/30 bg-white/50 text-brand-dark/80 hover:bg-white/80 cursor-pointer active:scale-90 transition-all shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
          <h2 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">Agenda</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowManualBooking(true)}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white text-xs font-bold cursor-pointer transition-colors active:scale-[0.97]"
        >
          <Plus className="w-3.5 h-3.5" />
          Cita manual
        </button>
      </div>

      {bookings === null ? (
        <div className="flex flex-col items-center gap-2 py-10 text-brand-dark/50">
          <Loader2 className="w-6 h-6 animate-spin" />
          <p className="text-xs font-sans">Cargando citas...</p>
        </div>
      ) : (
        <>
          <div className="bg-white/55 backdrop-blur-md border border-white/40 rounded-[22px] p-4 shadow-premium mb-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-sm text-brand-dark">
                {MONTH_NAMES[month]} <span className="text-[#f37b9b] font-extrabold">{year}</span>
              </h3>
              <div className="flex gap-2">
                <button type="button" onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-1.5 rounded-full border border-white/30 bg-white/50 text-brand-dark/70 cursor-pointer">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-1.5 rounded-full border border-white/30 bg-white/50 text-brand-dark/70 cursor-pointer">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {WEEK_DAYS.map((d) => (
                <div key={d} translate="no" className="notranslate text-[9px] font-bold text-brand-dark/40 uppercase">{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayIndex }).map((_, i) => <div key={`e${i}`} className="aspect-square" />)}
              {Array.from({ length: totalDays }).map((_, i) => {
                const day = i + 1;
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const hasBookings = !!bookingsByDate[dateStr]?.length;
                const isSelected = selectedDay === dateStr;
                const isBlocked = blockedDates.includes(dateStr);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(dateStr)}
                    className={`aspect-square rounded-full text-xs font-sans font-medium flex items-center justify-center relative cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#f37b9b] text-white font-bold'
                        : isBlocked
                          ? 'bg-red-500/10 text-red-400/80 line-through'
                          : hasBookings
                            ? 'bg-[#f37b9b]/15 text-brand-dark font-bold'
                            : 'text-brand-dark hover:bg-white/50'
                    }`}
                  >
                    {day}
                    {hasBookings && !isSelected && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#f37b9b]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedDay && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1 gap-2">
                <h4 className="text-xs font-bold text-brand-dark/60 uppercase tracking-wider">
                  {formatSpanishDate(selectedDay)}
                </h4>
                <button
                  type="button"
                  disabled={togglingBlock}
                  onClick={async () => {
                    setTogglingBlock(true);
                    const isBlocked = blockedDates.includes(selectedDay);
                    const updated = isBlocked
                      ? blockedDates.filter((d) => d !== selectedDay)
                      : [...blockedDates, selectedDay];
                    await onToggleBlocked(updated);
                    setTogglingBlock(false);
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all cursor-pointer disabled:opacity-60 ${
                    blockedDates.includes(selectedDay)
                      ? 'bg-red-500 text-white'
                      : 'bg-white/60 border border-white/50 text-brand-dark hover:bg-white/80'
                  }`}
                >
                  {togglingBlock ? <Loader2 className="w-3 h-3 animate-spin" /> : <Ban className="w-3 h-3" />}
                  {blockedDates.includes(selectedDay) ? 'Día bloqueado' : 'Bloquear día'}
                </button>
              </div>
              {dayList.length === 0 ? (
                <p className="text-xs text-brand-dark/50 font-sans px-1">No hay citas este día.</p>
              ) : (
                dayList.sort((a, b) => a.hora.localeCompare(b.hora)).map((b) => (
                  <div key={b.id} className="bg-white/55 backdrop-blur-md p-3.5 rounded-2xl border border-white/40 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-sm font-bold text-brand-dark">
                        <Clock className="w-3.5 h-3.5 text-[#f37b9b]" /> {b.hora}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${b.confirmed ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'}`}>
                        {b.confirmed ? 'Confirmada' : 'Pendiente'}
                      </span>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-brand-dark/80"><User className="w-3.5 h-3.5 text-brand-dark/40" /> {b.nombre}</p>
                    {b.telefono && <p className="flex items-center gap-1.5 text-xs text-brand-dark/80"><Phone className="w-3.5 h-3.5 text-brand-dark/40" /> {b.telefono}</p>}
                    <p className="text-xs text-brand-dark/70">{b.servicio}</p>
                    {b.precio !== null && <p className="text-xs font-bold text-[#f37b9b]">{formatCurrency(b.precio)}</p>}
                    <button
                      type="button"
                      disabled={cancelingId === b.id}
                      onClick={() => { setCancelTarget(b); setCancelReason(''); }}
                      className="mt-1 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {cancelingId === b.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      Cancelar cita
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {cancelTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-5"
            onClick={() => !cancelingId && setCancelTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-[24px] p-5 space-y-3.5 shadow-premium-lg"
            >
              <h3 className="font-display font-bold text-base text-brand-dark">Cancelar cita de {cancelTarget.nombre}</h3>
              <p className="text-xs text-brand-dark/60 font-sans">
                {formatSpanishDate(cancelTarget.fecha)} a las {cancelTarget.hora}. Si tiene teléfono, se abrirá WhatsApp para avisarle con el motivo que escribas.
              </p>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-brand-dark/60">¿Por qué se cancela? (opcional)</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Ej. Surgió un imprevisto ese día..."
                  rows={3}
                  className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b] resize-none"
                />
              </div>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={!!cancelingId}
                  onClick={() => setCancelTarget(null)}
                  className="flex-1 min-h-[46px] rounded-2xl border border-white/60 bg-white text-brand-dark font-display font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  Volver
                </button>
                <button
                  type="button"
                  disabled={!!cancelingId}
                  onClick={handleConfirmCancel}
                  className="flex-1 min-h-[46px] rounded-2xl bg-red-500 hover:bg-red-600 text-white font-display font-bold text-sm cursor-pointer transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  {cancelingId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Cancelar y avisar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showManualBooking && (
          <ManualBookingModal
            onClose={() => setShowManualBooking(false)}
            onCreated={(booking) => {
              setBookings((prev) => [...(prev || []), booking]);
              setSelectedDay(booking.fecha);
              setCurrentDate(new Date(booking.fecha + 'T00:00:00'));
              setShowManualBooking(false);
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ManualBookingModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (booking: Booking) => void;
}) {
  const { getServices } = useAssets();
  const services = getServices().filter((s) => s.activo !== false && s.visible !== false);

  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [servicio, setServicio] = useState('');
  const [precio, setPrecio] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  const isValid = nombre.trim().length >= 2 && servicio.trim().length > 0 && !!fecha && !!hora;

  const handleServiceSelect = (id: string) => {
    const svc = services.find((s) => s.id === id);
    if (svc) {
      setServicio(svc.nombre);
      setPrecio(String(svc.precio));
    }
  };

  const handleSubmit = async () => {
    setTouched(true);
    if (!isValid || isSaving) return;
    setIsSaving(true);
    const result = await createBooking({
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      servicio: servicio.trim(),
      precio: precio ? Number(precio) : null,
      fecha,
      hora,
    });
    if (result.error === 'day_blocked') {
      alert(result.message || 'Ese día no se trabaja. Elige otra fecha.');
      setIsSaving(false);
      return;
    }
    if (!result.id) {
      alert('No se pudo crear la cita. Intenta de nuevo.');
      setIsSaving(false);
      return;
    }
    // Manual bookings are created by Carlita herself, so mark them confirmed
    // right away (skips the WhatsApp confirmation-link step) so the reminder push still fires.
    await confirmBooking(result.id);
    onCreated({
      id: result.id,
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      servicio: servicio.trim(),
      precio: precio ? Number(precio) : null,
      fecha,
      hora,
      confirmed: true,
      reminderSent: false,
      createdAt: new Date().toISOString(),
    });
    setIsSaving(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-5"
      onClick={() => !isSaving && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[85vh] overflow-y-auto bg-white rounded-[24px] p-5 space-y-3.5 shadow-premium-lg"
      >
        <h3 className="font-display font-bold text-base text-brand-dark">Agendar cita manual</h3>
        <p className="text-xs text-brand-dark/60 font-sans">
          Para clientas que prefieren que tú les agendes la cita directamente.
        </p>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Nombre de la clienta *</label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. María Pérez"
            className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
          {touched && nombre.trim().length < 2 && <p className="text-[11px] text-rose-500">Escribe el nombre de la clienta.</p>}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Teléfono (opcional)</label>
          <input
            type="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Ej. +591 78548482"
            className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
          <p className="text-[10px] text-brand-dark/45">Incluye el código de país (ej. +591, +1, +54) para poder avisarle por WhatsApp.</p>
        </div>

        {services.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-dark/60">Elegir de la lista de servicios (opcional)</label>
            <select
              onChange={(e) => handleServiceSelect(e.target.value)}
              defaultValue=""
              className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
            >
              <option value="" disabled>Selecciona un servicio...</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.nombre} — {formatCurrency(s.precio)}</option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Servicio *</label>
          <input
            type="text"
            value={servicio}
            onChange={(e) => setServicio(e.target.value)}
            placeholder="Ej. Set Acrílico"
            className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
          {touched && servicio.trim().length === 0 && <p className="text-[11px] text-rose-500">Escribe qué servicio se hará.</p>}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Precio en Bs. (opcional)</label>
          <input
            type="number"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            placeholder="Ej. 150"
            className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-dark/60">Fecha *</label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-dark/60">Hora *</label>
            <select
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              className="w-full bg-brand-bg/60 border border-white/50 rounded-xl px-3 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b]"
            >
              <option value="" disabled>Elegir</option>
              {CONFIG.horarios.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-2xl border border-white/60 bg-white text-brand-dark font-display font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSubmit}
            className="flex-1 min-h-[46px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white font-display font-bold text-sm cursor-pointer transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Agendar
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------- Notificaciones ----------

function NotificacionesView({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState<'idle' | 'working' | 'enabled' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const handleEnable = async () => {
    setStatus('working');
    const res = await enablePushNotifications();
    if (res.success) {
      setStatus('enabled');
    } else {
      setStatus('error');
      setError(res.error || 'No se pudo activar.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Notificaciones" onBack={onBack} />
      <div className="bg-white/55 backdrop-blur-md p-5 rounded-[22px] border border-white/40 space-y-4">
        <p className="text-sm text-brand-dark/80 font-sans leading-relaxed">
          Actívalas para recibir un aviso en tu celular 2 horas antes de cada cita que confirmes.
        </p>
        <button
          type="button"
          onClick={handleEnable}
          disabled={status === 'working'}
          className="w-full min-h-[52px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] disabled:opacity-70 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-4.5 h-4.5" />
          {status === 'working' ? 'Activando...' : status === 'enabled' ? 'Notificaciones activadas' : 'Activar notificaciones'}
        </button>
        {status === 'enabled' && (
          <button
            type="button"
            onClick={() => sendTestPush()}
            className="w-full py-2.5 rounded-xl bg-white/60 border border-white/50 text-brand-dark text-xs font-bold cursor-pointer"
          >
            Enviar notificación de prueba
          </button>
        )}
        {status === 'error' && error && <p className="text-[11px] text-red-500">{error}</p>}
      </div>
    </motion.div>
  );
}

// ---------- Seguridad (cambiar PIN) ----------

function SeguridadView({ onBack }: { onBack: () => void }) {
  const { getPanelPin, updateDraftPanelPin, saveChanges } = useAssets();
  const currentPin = getPanelPin();

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    setSaved(false);
    if (newPin.trim().length < 4) {
      setError('El PIN debe tener al menos 4 dígitos.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Los dos PIN no coinciden.');
      return;
    }
    setIsSaving(true);
    updateDraftPanelPin(newPin.trim());
    const res = await saveChanges({ panelPin: newPin.trim() });
    setIsSaving(false);
    if (res.success) {
      setSaved(true);
      setNewPin('');
      setConfirmPin('');
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Seguridad" onBack={onBack} />
      <div className="bg-white/55 backdrop-blur-md p-5 rounded-[22px] border border-white/40 space-y-4">
        <p className="text-sm text-brand-dark/80 font-sans leading-relaxed">
          Este PIN se pide cada vez que alguien intenta entrar a este panel o al Panel de
          Administrador — así, aunque alguien encuentre el link, no puede entrar sin saberlo.
        </p>

        <div className="flex items-center justify-between bg-brand-bg/60 rounded-2xl px-4 py-3">
          <span className="text-xs font-bold text-brand-dark/60">PIN actual</span>
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-brand-dark tracking-[0.2em]">
              {showPin ? currentPin : '•'.repeat(currentPin.length)}
            </span>
            <button type="button" onClick={() => setShowPin((v) => !v)} className="text-brand-dark/50 cursor-pointer">
              {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Nuevo PIN</label>
          <input
            type="text"
            inputMode="numeric"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="Mínimo 4 dígitos"
            className="w-full bg-white/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b] tracking-widest"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-brand-dark/60">Repite el nuevo PIN</label>
          <input
            type="text"
            inputMode="numeric"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value)}
            placeholder="Vuelve a escribirlo"
            className="w-full bg-white/60 border border-white/50 rounded-xl px-3.5 py-2.5 text-sm text-brand-dark focus:outline-none focus:border-[#f37b9b] tracking-widest"
          />
        </div>

        {error && <p className="text-[11px] text-red-500 font-sans">{error}</p>}
        {saved && <p className="text-[11px] text-emerald-600 font-sans font-bold">¡PIN actualizado!</p>}

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || !newPin || !confirmPin}
          className="w-full min-h-[52px] rounded-2xl bg-[#f37b9b] hover:opacity-90 disabled:opacity-60 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity"
        >
          {isSaving ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Lock className="w-4.5 h-4.5" />}
          {isSaving ? 'Guardando...' : 'Cambiar PIN'}
        </button>
      </div>
    </motion.div>
  );
}

// ---------- Reseñas (moderation) ----------

function ResenasView({ onBack }: { onBack: () => void }) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  useEffect(() => {
    listReviews().then(setReviews);
  }, []);

  const handleDelete = async (review: Review) => {
    if (!window.confirm(`¿Eliminar la reseña de ${review.nombre}? Esta acción no se puede deshacer.`)) return;
    setDeletingId(review.id);
    const ok = await deleteReview(review.id);
    if (ok) {
      setReviews((prev) => (prev || []).filter((r) => r.id !== review.id));
    } else {
      alert('No se pudo eliminar la reseña. Intenta de nuevo.');
    }
    setDeletingId(null);
  };

  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
      <ScreenHeader title="Reseñas" onBack={onBack} />

      {reviews === null ? (
        <div className="flex flex-col items-center gap-2 py-10 text-brand-dark/50">
          <Loader2 className="w-6 h-6 animate-spin" />
          <p className="text-xs font-sans">Cargando reseñas...</p>
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-xs text-brand-dark/50 font-sans px-1">Todavía no hay reseñas.</p>
      ) : (
        <div className="space-y-2.5">
          {reviews
            .slice()
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map((r) => (
              <div key={r.id} className="bg-white/55 backdrop-blur-md p-3.5 rounded-2xl border border-white/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-dark">{r.nombre}</span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={`w-3.5 h-3.5 ${n <= r.estrellas ? 'fill-[#f37b9b] text-[#f37b9b]' : 'text-brand-dark/15'}`} />
                    ))}
                  </div>
                </div>
                {r.mensaje && <p className="text-xs text-brand-dark/75 font-sans leading-relaxed">{r.mensaje}</p>}
                {r.imagen && (
                  <button
                    type="button"
                    onClick={() => setZoomedImage(r.imagen!)}
                    className="block w-full h-28 rounded-xl overflow-hidden cursor-zoom-in border border-white/30"
                  >
                    <img src={r.imagen} alt={`Foto de la reseña de ${r.nombre}`} className="w-full h-full object-cover" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={deletingId === r.id}
                  onClick={() => handleDelete(r)}
                  className="mt-1 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 transition-all cursor-pointer disabled:opacity-60"
                >
                  {deletingId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  Eliminar reseña
                </button>
              </div>
            ))}
        </div>
      )}

      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-5"
            onClick={() => setZoomedImage(null)}
          >
            <img src={zoomedImage} alt="Foto de reseña ampliada" className="max-w-full max-h-full rounded-2xl object-contain" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ---------- Shared save bar ----------

function SaveBar({ onSave, isSaving }: { onSave: () => void; isSaving: boolean }) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={isSaving}
      className="w-full min-h-[52px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] disabled:opacity-70 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer sticky bottom-4"
    >
      {isSaving ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Check className="w-4.5 h-4.5" />}
      {isSaving ? 'Guardando...' : 'Guardar cambios'}
    </button>
  );
}
