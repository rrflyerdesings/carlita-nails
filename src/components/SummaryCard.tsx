/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, Gem } from 'lucide-react';
import { CONFIG } from '../config/config';
import { AppState } from '../types';
import { getServiceDescription, formatSpanishDate } from '../utils/whatsapp';
import { formatCurrency } from '../utils/currency';
import { useAssets } from '../context/AssetContext';

interface SummaryCardProps {
  state: AppState;
}

export default function SummaryCard({ state }: SummaryCardProps) {
  const { getCategories } = useAssets();
  const isSelected = !!state.flujoSeleccionado;
  const price = state.precioEstimado;
  const serviceText = getServiceDescription(state, getCategories());
  const dateText = state.fecha ? formatSpanishDate(state.fecha) : null;
  const timeText = state.hora;

  return (
    <div 
      className="w-full bg-white/45 backdrop-blur-md border border-white/20 rounded-[22px] p-4 shadow-premium select-none transition-all duration-300"
      style={{
        boxShadow: '0 16px 32px -10px rgba(62,42,42,0.1), inset 0 0 0 1px rgba(255,255,255,0.4)'
      }}
      id="bottom-floating-summary"
    >
      <div className="flex items-center justify-between gap-4">
        {/* Left: Summary Details */}
        <div className="flex-1 min-w-0">
          <span className="text-[9.5px] uppercase font-display font-black text-[#f37b9b] tracking-widest flex items-center gap-1">
            <Gem className="w-3 h-3" /> Resumen
          </span>

          {!isSelected ? (
            <p className="text-xs font-sans text-brand-dark/50 mt-1 italic">
              Aún no has seleccionado un servicio.
            </p>
          ) : (
            <div className="mt-1 space-y-1">
              <h5 className="font-display font-bold text-[13.5px] sm:text-sm text-brand-dark truncate leading-tight">
                {serviceText}
              </h5>
              
              {/* Optional Date & Time Display */}
              {(dateText || timeText) && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-brand-dark/75 font-sans font-medium">
                  {dateText && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#f37b9b] shrink-0" />
                      {dateText.split(',')[0]}
                    </span>
                  )}
                  {timeText && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#f37b9b] shrink-0" />
                      {timeText}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Price Bubble with subtle spring animation */}
        <div className="text-right shrink-0 flex flex-col items-end justify-center">
          <span className="text-[9px] uppercase tracking-widest font-display font-bold text-brand-dark/40">
            {state.flujoSeleccionado === 'galeria' ? 'Precio' : 'Total estimado'}
          </span>
          <motion.span
            key={price}
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            className={`notranslate font-display font-black ${state.flujoSeleccionado === 'galeria' ? 'text-[11px] sm:text-xs' : 'text-lg sm:text-xl'} text-[#f37b9b]`}
            translate="no"
          >
            {state.flujoSeleccionado === 'galeria' ? 'A confirmar' : formatCurrency(price)}
          </motion.span>
        </div>
      </div>
    </div>
  );
}
