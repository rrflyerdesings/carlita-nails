/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';
import { CONFIG } from '../config/config';
import { useAssets } from '../context/AssetContext';
import AssetRenderer from './AssetRenderer';
import { formatCurrency } from '../utils/currency';

interface ServiceCardProps {
  id: string;
  nombre: string;
  precio: number;
  descripcion: string;
  icono: string;
  seleccionado: boolean;
  onClick: () => void;
  showPricePrefix?: boolean;
}

export default function ServiceCard({
  id,
  nombre,
  precio,
  descripcion,
  icono,
  seleccionado,
  onClick,
  showPricePrefix = true,
}: ServiceCardProps) {
  const { getServiceIcon } = useAssets();
  const serviceIcon = getServiceIcon(id, icono);

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.97, y: 1 }}
      transition={{ type: 'spring', stiffness: 350, damping: 20 }}
      className="w-full text-left"
    >
      <button
        type="button"
        onClick={onClick}
        id={`service-card-${nombre.toLowerCase().replace(/\s+/g, '-')}`}
        className={`relative w-full text-left p-4 sm:p-5 rounded-[22px] bg-white/45 backdrop-blur-md border transition-all duration-300 select-none cursor-pointer outline-none overflow-hidden group shadow-premium ${
          seleccionado
            ? 'border-[#f37b9b]/50'
            : 'border-white/20 hover:border-[#f37b9b]/20'
        }`}
        style={seleccionado ? {
          boxShadow: '0 16px 32px -10px rgba(220,151,143,0.25), inset 0 0 0 1px rgba(255,255,255,0.4)'
        } : {
          boxShadow: '0 12px 30px -15px rgba(62,42,42,0.08), inset 0 0 0 1px rgba(255,255,255,0.4)'
        }}
      >
        {/* Soft Background Highlight on Select */}
        <AnimatePresence>
          {seleccionado && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-gradient-to-r from-[#f37b9b]/5 to-[#f37b9b]/5 pointer-events-none"
            />
          )}
        </AnimatePresence>

        <div className="flex items-start gap-3.5 relative z-10">
          {/* Lucide Icon Container */}
          <motion.div 
            animate={seleccionado ? { 
              scale: 1.06,
              rotate: [0, -3, 3, 0]
            } : { 
              scale: 1,
              rotate: 0 
            }}
            transition={{ duration: 0.35 }}
            className={`relative overflow-hidden flex items-center justify-center w-11 h-11 rounded-[14px] shrink-0 transition-all shadow-sm ${
              seleccionado 
                ? 'bg-[#f37b9b] text-white shadow-[0_4px_12px_rgba(220,151,143,0.3)]' 
                : 'bg-[#f37b9b]/10 text-[#f37b9b]'
            }`}
          >
            <AssetRenderer asset={serviceIcon} className={`w-5 h-5 ${seleccionado ? 'animate-pulse' : ''}`} />
          </motion.div>

          {/* Text Content Area */}
          <div className="flex-1 min-w-0 pr-6">
            <h4 className="font-display font-bold text-[15px] sm:text-base text-brand-dark leading-tight tracking-tight">
              {nombre}
            </h4>
            
            <p className="font-sans text-[11px] sm:text-[11.5px] text-brand-dark/70 mt-1 leading-relaxed line-clamp-2">
              {descripcion}
            </p>
            
            <div className="mt-2.5 flex items-baseline gap-1">
              {showPricePrefix && (
                <span className="text-[9px] uppercase tracking-wider font-display font-bold text-brand-dark/40">
                  Desde
                </span>
              )}
              <span translate="no" className="notranslate font-display font-bold text-sm sm:text-base text-[#f37b9b]">
                {formatCurrency(precio)}
              </span>
            </div>
          </div>
        </div>

        {/* Selected Radio / Check Indicator with micro-glow & bounce */}
        <div
          className={`absolute top-4 right-4 w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all duration-300 ${
            seleccionado
              ? 'bg-[#f37b9b] border-[#f37b9b] shadow-[0_0_8px_rgba(220,151,143,0.45)]'
              : 'border-brand-dark/15 bg-white/50'
          }`}
        >
          <AnimatePresence>
            {seleccionado && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 450, damping: 14 }}
              >
                <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </button>
    </motion.div>
  );
}
