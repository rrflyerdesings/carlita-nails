/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Calendar from '../components/Calendar';
import { CONFIG } from '../config/config';
import { ArrowLeft, ArrowRight, Clock, Check, CalendarDays } from 'lucide-react';
import { formatSpanishDate } from '../utils/whatsapp';

interface Step3DateTimeProps {
  selectedDate: string | null;
  selectedTime: string | null;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  nextStep: () => void;
  prevStep: () => void;
}

export default function Step3DateTime({
  selectedDate,
  selectedTime,
  onSelectDate,
  onSelectTime,
  nextStep,
  prevStep,
}: Step3DateTimeProps) {
  const allowNext = !!selectedDate && !!selectedTime;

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
      className="space-y-4.5 select-none" 
      id="step-3-date-time"
    >
      {/* Back navigation & Header (compact and elegant) */}
      <div className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={prevStep}
          id="btn-date-time-back"
          className="p-3 rounded-2xl border border-white/20 bg-white/45 text-brand-dark/80 hover:bg-white/80 hover:shadow-premium cursor-pointer active:scale-[0.92] transition-all shrink-0 backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </button>
        <div className="min-w-0">
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#f37b9b]">
            Agenda tu cita
          </span>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-tight">
            Fecha y Hora deseada
          </h2>
        </div>
      </div>

      {/* Date Picker Section */}
      <motion.div variants={itemVariants} className="space-y-2">
        <h3 className="font-display font-bold text-sm text-brand-dark tracking-tight flex items-center gap-1.5 pl-1">
          <CalendarDays className="w-4 h-4 text-[#f37b9b]" /> Selecciona un día *
        </h3>
        <Calendar selectedDate={selectedDate} onSelectDate={onSelectDate} />
      </motion.div>

      {/* Time Picker Section */}
      <motion.div variants={itemVariants} className="space-y-2.5">
        <h3 className="font-display font-bold text-sm text-brand-dark tracking-tight flex items-center gap-1.5 pl-1">
          <Clock className="w-4 h-4 text-[#f37b9b]" /> Selecciona una hora *
        </h3>
        
        {/* Selected date feedback with smooth layout animation */}
        <AnimatePresence mode="wait">
          {selectedDate && (
            <motion.p 
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="text-xs font-sans text-brand-dark/75 pl-1"
            >
              Horarios disponibles para el <span className="font-bold text-[#f37b9b]">{formatSpanishDate(selectedDate)}</span>:
            </motion.p>
          )}
        </AnimatePresence>

        {/* Hours grid with responsive items */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" id="hours-slots-grid">
          {CONFIG.horarios.map((hour) => {
            const isSelected = selectedTime === hour;
            return (
              <motion.button
                type="button"
                key={hour}
                onClick={() => onSelectTime(hour)}
                id={`time-chip-${hour.replace(/[:\s]/g, '-')}`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                className={`relative py-3 rounded-xl border text-[11px] sm:text-xs font-display font-bold tracking-wide transition-all duration-300 cursor-pointer outline-none flex items-center justify-center gap-1 shadow-premium ${
                  isSelected
                    ? 'bg-[#f37b9b] border-[#f37b9b] text-white shadow-[0_4px_12px_rgba(220,151,143,0.4)] scale-[1.02]'
                    : 'border-white/20 bg-white/45 text-brand-dark hover:border-[#f37b9b]/20 hover:bg-white/80'
                }`}
                style={isSelected ? {
                  boxShadow: '0 8px 18px -4px rgba(220,151,143,0.45)'
                } : {}}
              >
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 14 }}
                    >
                      <Check className="w-3 h-3 stroke-[3.5] text-white" />
                    </motion.div>
                  )}
                </AnimatePresence>
                <span>{hour}</span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Visual Validations */}
      <AnimatePresence>
        {!allowNext && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="p-3 bg-[#f37b9b]/10 border border-[#f37b9b]/20 rounded-xl text-center"
          >
            <p className="text-[11.5px] text-brand-dark/70 font-sans font-medium">
              {!selectedDate && !selectedTime
                ? 'Por favor elige un día y un horario.'
                : !selectedDate
                ? 'Por favor selecciona una fecha del calendario.'
                : 'Por favor selecciona un horario de los disponibles.'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Button Action */}
      <motion.div variants={itemVariants} className="pt-2">
        <div className="relative group">
          <div className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-[#f37b9b] to-[#f37b9b] opacity-0 blur-lg transition-all duration-500 pointer-events-none ${
            allowNext ? 'group-hover:opacity-30' : ''
          }`} />
          <motion.button
            type="button"
            onClick={nextStep}
            disabled={!allowNext}
            id="btn-datetime-continue"
            whileHover={allowNext ? { scale: 1.01 } : {}}
            whileTap={allowNext ? { scale: 0.96 } : {}}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className={`w-full min-h-[56px] rounded-2xl font-display font-semibold text-base tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              allowNext
                ? 'bg-gradient-to-r from-[#f37b9b] via-[#ef6b8e] to-[#e8547e] text-white shadow-premium hover:shadow-premium-lg'
                : 'bg-brand-pink-light/40 text-brand-dark/30 cursor-not-allowed border border-white/20'
            }`}
          >
            <span>Continuar</span>
            <ArrowRight className="w-4.5 h-4.5 stroke-[2.5]" />
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
