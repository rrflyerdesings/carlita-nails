/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppState } from '../types';
import { CONFIG } from '../config/config';
import { ArrowLeft, Send, CheckCircle2, AlertCircle, FileText, Calendar, Clock, Image as ImageIcon, User, Phone } from 'lucide-react';
import { getServiceDescription, formatSpanishDate, generateWhatsAppLink } from '../utils/whatsapp';
import { formatCurrency } from '../utils/currency';
import { useAssets } from '../context/AssetContext';
import { createBooking } from '../utils/cloudflare';

interface Step6SummaryWhatsAppProps {
  state: AppState;
  prevStep: () => void;
}

export default function Step6SummaryWhatsApp({ state, prevStep }: Step6SummaryWhatsAppProps) {
  const { getRetiroPrevio, getCategories } = useAssets();
  const categories = getCategories();
  const price = state.precioEstimado;
  const serviceText = getServiceDescription(state, categories);
  const dateText = formatSpanishDate(state.fecha);
  const timeText = state.hora || 'No seleccionado';

  // Premium interaction states for WhatsApp button
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [isTapped, setIsTapped] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleWhatsAppButtonClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rippleId = Date.now();
    setRipples((prev) => [...prev, { id: rippleId, x, y }]);

    setShowWarningModal(true);
  };

  const handleConfirmSend = async () => {
    if (isSending) return;
    setIsSending(true);
    setIsTapped(true);

    // Save the booking so it can be confirmed and get a 2-hour-before reminder,
    // then include that confirmation link in the WhatsApp message.
    let confirmUrl: string | undefined;
    try {
      const result = await createBooking({
        nombre: state.nombre,
        telefono: state.telefono,
        servicio: serviceText,
        precio: state.flujoSeleccionado === 'galeria' ? null : price,
        fecha: state.fecha || '',
        hora: state.hora || '',
      });
      if (result.error === 'day_blocked') {
        alert(result.message || 'Ese día no se trabaja. Por favor elige otra fecha.');
        setIsTapped(false);
        setIsSending(false);
        setShowWarningModal(false);
        return;
      }
      if (result.id) {
        confirmUrl = `${window.location.origin}${window.location.pathname}#confirmar?id=${result.id}`;
      }
    } catch (err) {
      console.warn('Could not save booking, continuing without a confirmation link:', err);
    }

    const whatsappUrl = generateWhatsAppLink(state, getRetiroPrevio().precio, categories, confirmUrl);

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setIsTapped(false);
    setIsSending(false);
    setShowWarningModal(false);
  };

  // Staggered entrance variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.02,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.98 },
    show: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { type: 'spring', stiffness: 130, damping: 18 } 
    },
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-4 px-0.5 select-none" 
      id="step-6-summary-whatsapp"
    >
      {/* Back navigation & Header */}
      <div className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={prevStep}
          id="btn-summary-back"
          className="p-3 rounded-2xl border border-white/20 bg-white/45 text-brand-dark/80 hover:bg-white/80 hover:shadow-premium cursor-pointer active:scale-[0.92] transition-all shrink-0 backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </button>
        <div className="min-w-0">
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#f37b9b]">
            Paso final
          </span>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-tight">
            Resumen de tu cotización
          </h2>
        </div>
      </div>

      {/* Confirmation Success Check */}
      <motion.div 
        variants={itemVariants}
        className="flex flex-col items-center justify-center p-5 bg-white/45 backdrop-blur-md border border-white/25 rounded-[22px] shadow-premium text-center space-y-2"
        style={{
          boxShadow: '0 12px 30px -15px rgba(62,42,42,0.06), inset 0 0 0 1px rgba(255,255,255,0.4)'
        }}
      >
        <motion.div 
          initial={{ scale: 0.6, rotate: -15 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 15 }}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 shadow-sm"
        >
          <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
        </motion.div>
        <h3 className="font-display font-bold text-base text-brand-dark">
          ¡Tu resumen está listo!
        </h3>
        <p className="font-sans text-xs text-brand-dark/70 leading-relaxed max-w-xs">
          Revisa los detalles abajo. Al pulsar el botón, abriremos WhatsApp con el mensaje estructurado para solicitar tu cita.
        </p>
      </motion.div>

      {/* Summary Detail Card */}
      <motion.div 
        variants={itemVariants}
        className="bg-white/45 backdrop-blur-md border border-white/25 rounded-[22px] shadow-premium overflow-hidden"
        style={{
          boxShadow: '0 12px 30px -15px rgba(62,42,42,0.06), inset 0 0 0 1px rgba(255,255,255,0.4)'
        }}
      >
        <div className="p-4 bg-white/60 border-b border-white/20 flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#f37b9b] stroke-[2.2]" />
          <h4 className="font-display font-bold text-[10.5px] text-brand-dark/50 uppercase tracking-widest">
            Detalles de la Cita
          </h4>
        </div>
        <div className="p-4 sm:p-5 divide-y divide-brand-dark/10 space-y-3.5">
          {/* Cliente */}
          <div className="pt-0 flex justify-between items-start gap-4">
            <span className="text-xs font-display font-bold text-brand-dark/45 flex items-center gap-1.5 mt-0.5">
              <User className="w-3.5 h-3.5 text-[#f37b9b]/70" /> Clienta:
            </span>
            <div className="text-right">
              <p className="text-xs font-sans font-bold text-brand-dark">
                {state.nombre}
              </p>
              {state.telefono && (
                <p className="text-[10px] font-sans text-brand-dark/65 mt-0.5">
                  {state.telefono}
                </p>
              )}
            </div>
          </div>

          {/* Servicio */}
          <div className="pt-3.5 flex justify-between items-start gap-4">
            <span className="text-xs font-display font-bold text-brand-dark/45 flex items-center gap-1.5 mt-0.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#f37b9b]/70" /> Servicio:
            </span>
            <span className="text-xs font-sans font-bold text-brand-dark text-right leading-relaxed max-w-[190px]">
              {serviceText}
            </span>
          </div>

          {/* Fecha / Hora */}
          <div className="pt-3.5 flex justify-between items-start gap-4">
            <span className="text-xs font-display font-bold text-brand-dark/45 flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5 text-[#f37b9b]/70" /> Fecha y Hora:
            </span>
            <div className="text-right">
              <p className="text-xs font-sans font-bold text-brand-dark">
                {dateText}
              </p>
              <p className="text-[10.5px] font-sans text-[#f37b9b] font-bold mt-0.5 flex items-center justify-end gap-1">
                <Clock className="w-3 h-3 text-[#f37b9b]" /> {timeText}
              </p>
            </div>
          </div>

          {/* Fotos Referencia */}
          {state.imagenes.length > 0 && (
            <div className="pt-3.5 flex justify-between items-center gap-4">
              <span className="text-xs font-display font-bold text-brand-dark/45 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#f37b9b]/70" /> Imágenes:
              </span>
              <span className="text-xs font-sans font-bold text-brand-dark bg-white/70 px-2 py-0.5 rounded-full border border-white/50 shadow-xs">
                {state.imagenes.length} {state.imagenes.length === 1 ? 'foto' : 'fotos'} adjuntas
              </span>
            </div>
          )}

          {/* Highly prominent custom price block */}
          <div className="pt-3.5">
            <div className="p-4 bg-gradient-to-br from-white/90 to-[#f37b9b]/10 rounded-[18px] border border-[#f37b9b]/25 flex flex-col items-center justify-center text-center shadow-xs">
              <span className="text-[10px] font-display font-bold text-[#f37b9b] uppercase tracking-widest">
                {state.flujoSeleccionado === 'galeria' ? 'Precio' : 'Total Estimado'}
              </span>
              <motion.span
                key={price}
                initial={{ scale: 0.94, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 350, damping: 15 }}
                className={`notranslate font-display font-black ${state.flujoSeleccionado === 'galeria' ? 'text-base sm:text-lg' : 'text-3xl sm:text-4xl'} text-[#f37b9b] mt-0.5 tracking-tight`}
                translate="no"
              >
                {state.flujoSeleccionado === 'galeria' ? 'A confirmar según diseño' : formatCurrency(price)}
              </motion.span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Disclaimers & Advice block */}
      <motion.div variants={itemVariants} className="space-y-2.5">
        {/* Warning disclaimer */}
        <div className="flex gap-3 p-4 bg-[#f37b9b]/10 border border-[#f37b9b]/20 rounded-[22px] text-[#a83f5c]">
          <AlertCircle className="w-4 h-4 text-[#f37b9b] shrink-0 mt-0.5 stroke-[2.2]" />
          <p className="text-[11px] leading-relaxed font-sans text-[#a83f5c]/90 font-medium">
            {CONFIG.mensajes.disclaimerPrecio}
          </p>
        </div>

        {/* Photos advice */}
        {state.imagenes.length > 0 && (
          <div className="p-4 bg-[#f37b9b]/10 border border-[#f37b9b]/20 rounded-[22px] text-center">
            <p className="text-[11px] font-sans text-brand-dark/95 leading-relaxed font-medium">
              📷 <strong>Recuerda:</strong> Después de abrir WhatsApp, envía tus <strong>{state.imagenes.length} imágenes de referencia</strong> para que Carlita pueda revisar tu diseño.
            </p>
          </div>
        )}

      </motion.div>

      {/* Large green WhatsApp Button */}
      <motion.div variants={itemVariants} className="pt-2">
        <div className="relative w-full group/whatsapp">
          {/* Backdrop Glow, brightens on hover */}
          <div className="absolute -inset-1 rounded-2xl bg-[#f37b9b] opacity-30 blur-lg transition-opacity duration-500 group-hover/whatsapp:opacity-60 pointer-events-none" />

          <motion.a
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppButtonClick}
            id="btn-whatsapp-submit"
            animate={{
              boxShadow: [
                "0 8px 24px -5px rgba(243, 123, 155, 0.22)",
                "0 12px 32px -3px rgba(243, 123, 155, 0.4)",
                "0 8px 24px -5px rgba(243, 123, 155, 0.22)"
              ]
            }}
            whileHover={{
              scale: 1.025,
              y: -2,
              boxShadow: "0 16px 36px -4px rgba(243, 123, 155, 0.55)"
            }}
            whileTap={{
              scale: 0.97,
              boxShadow: "0 15px 40px rgba(243, 123, 155, 0.65)"
            }}
            transition={{
              boxShadow: { repeat: Infinity, duration: 3, ease: "easeInOut" },
              scale: { type: 'spring', stiffness: 400, damping: 17 },
              y: { type: 'spring', stiffness: 400, damping: 17 }
            }}
            className="group relative w-full h-[64px] rounded-2xl bg-[#f37b9b] text-white shadow-premium transition-colors duration-300 hover:bg-[#ef6b8e] flex items-center justify-center gap-3.5 cursor-pointer text-left px-6 overflow-hidden select-none"
          >
            {/* Shine sweep effect on hover */}
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            {/* High-fidelity Ripple render */}
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                className="absolute bg-[#facbd2]/40 rounded-full pointer-events-none animate-ripple"
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: 180,
                  height: 180,
                  marginLeft: -90,
                  marginTop: -90,
                }}
              />
            ))}

            {/* Official WhatsApp Logo SVG */}
            <svg
              viewBox="0 0 24 24"
              className="w-6.5 h-6.5 fill-white shrink-0 filter drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.15)]"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12.031 2c-5.511 0-9.99 4.479-9.99 9.99 0 2.052.622 4.02 1.8 5.688l-1.91 5.96 6.13-1.859c1.551.879 3.298 1.341 5.092 1.341 5.511 0 9.991-4.479 9.991-9.99 0-5.511-4.48-9.99-9.991-9.99zm6.602 14.122c-.271.761-1.353 1.391-2.152 1.541-.531.101-1.222.181-3.562-.79-2.992-1.242-4.902-4.282-5.052-4.482-.15-.2-1.222-1.621-1.222-3.092 0-1.472.751-2.192 1.022-2.482.271-.29.591-.361.791-.361.2 0 .4 0 .581.011.191.01.441-.071.692.531.251.611.862 2.102.932 2.252.071.15.12.33.02.53-.1.2-.151.32-.301.5-.15.18-.321.4-.461.53-.16.151-.331.31-.141.631.191.321.842 1.391 1.8 2.251.961.852 1.771 1.122 2.092 1.282.321.16.511.13.701-.091.191-.22.812-.942 1.032-1.262.22-.321.441-.271.741-.161.302.111 1.912.902 2.242 1.072.33.17.551.251.631.391.08.141.08.812-.191 1.572z" />
            </svg>

            {/* Structured text labels */}
            <div className="flex flex-col select-none">
              <span className="font-display font-extrabold text-[15px] sm:text-[16px] tracking-wide leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.12)]">
                Reservar por WhatsApp
              </span>
              <span className="text-[10.5px] sm:text-[11px] font-sans font-semibold text-white/90 tracking-normal mt-1.5 leading-none">
                Se abrirá WhatsApp con tu mensaje listo.
              </span>
            </div>
          </motion.a>
        </div>
      </motion.div>

      {/* Pre-send confirmation popup */}
      <AnimatePresence>
        {showWarningModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-5"
            onClick={() => !isSending && setShowWarningModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs bg-brand-bg rounded-[24px] shadow-premium-lg p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center">
                  <AlertCircle className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <p className="text-[13px] leading-relaxed font-sans text-brand-dark pt-1">
                  WhatsApp abrirá el mensaje ya escrito, pero <strong>todavía no se ha enviado</strong>. Revisa que no se haya modificado nada y luego <strong>presiona el botón de enviar (➤) dentro de WhatsApp</strong>. Si no lo envías, tu cita no le llegará a Carlita.
                </p>
              </div>

              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={isSending}
                className="w-full min-h-[50px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] disabled:opacity-70 text-white font-display font-bold text-sm tracking-wide shadow-[0_10px_24px_-5px_rgba(243,123,155,0.5)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.97]"
              >
                {isSending ? 'Abriendo WhatsApp...' : 'Ok, entendido'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
