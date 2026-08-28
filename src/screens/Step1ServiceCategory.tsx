/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Star, Award, Flame } from 'lucide-react';
import { FlowType } from '../types';
import { useAssets } from '../context/AssetContext';
import AssetRenderer from '../components/AssetRenderer';

interface Step1ServiceCategoryProps {
  selected: FlowType | null;
  onSelect: (category: FlowType) => void;
  nextStep: () => void;
}

export default function Step1ServiceCategory({
  selected,
  onSelect,
  nextStep,
}: Step1ServiceCategoryProps) {
  const { getCategoryIcon } = useAssets();
  const [clickPending, setClickPending] = React.useState<FlowType | null>(null);

  const options = [
    {
      id: 'nuevo_set' as FlowType,
      title: 'Nuevo Set',
      description: 'Diseña unas uñas completamente nuevas.',
      badgeIcon: Star,
      badge: 'Más solicitado',
      colorClass: 'from-[#f37b9b]/10 to-[#f37b9b]/5',
      glowColor: 'rgba(220,151,143,0.3)',
      iconBg: 'bg-[#f37b9b]/15 text-[#f37b9b]',
      iconSelectedBg: 'bg-[#f37b9b] text-white',
    },
    {
      id: 'relleno' as FlowType,
      title: 'Relleno',
      description: 'Dale mantenimiento a tus uñas actuales.',
      badgeIcon: Award,
      badge: 'Recomendado',
      colorClass: 'from-[#f37b9b]/10 to-[#f37b9b]/5',
      glowColor: 'rgba(197,160,89,0.25)',
      iconBg: 'bg-[#f37b9b]/15 text-[#f37b9b]',
      iconSelectedBg: 'bg-[#f37b9b] text-white',
    },
    {
      id: 'retiro' as FlowType,
      title: 'Retiro',
      description: 'Retira tus uñas de forma segura.',
      badgeIcon: Flame,
      badge: 'Servicio popular',
      colorClass: 'from-[#3E2A2A]/10 to-[#f37b9b]/5',
      glowColor: 'rgba(62,42,42,0.15)',
      iconBg: 'bg-[#3E2A2A]/15 text-[#3E2A2A]',
      iconSelectedBg: 'bg-[#3E2A2A] text-white',
    },
  ];

  // Microinteraction: select card, highlight, and auto-advance after 450ms
  const handleCardClick = (id: FlowType) => {
    if (clickPending) return;
    setClickPending(id);
    onSelect(id);

    setTimeout(() => {
      nextStep();
      // Reset pending state in case they navigate back later
      setClickPending(null);
    }, 450);
  };

  // Entrance variants for staggered Apple-like cards
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12, scale: 0.98 },
    show: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { 
        type: 'spring',
        stiffness: 125,
        damping: 18,
      } 
    },
  };

  return (
    <div className="space-y-5 select-none" id="step-1-category-selection">
      {/* Step Title Area (Compact and warmth centered) */}
      <div className="space-y-1 text-center px-4">
        <motion.h2 
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="font-display font-extrabold text-xl sm:text-2xl text-brand-dark tracking-tight"
        >
          ¿Cómo podemos ayudarte hoy?
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="font-sans text-[12.5px] sm:text-sm text-brand-dark/65"
        >
          Selecciona el servicio que deseas cotizar.
        </motion.p>
      </div>

      {/* Premium Cards Stack */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-3 px-1 pt-1"
      >
        {options.map((opt) => {
          const isSelected = selected === opt.id;
          const categoryIcon = getCategoryIcon(opt.id);

          return (
            <motion.div
              key={opt.id}
              variants={itemVariants}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97, y: 1 }}
              transition={{ type: 'spring', stiffness: 350, damping: 20 }}
            >
              <button
                type="button"
                onClick={() => handleCardClick(opt.id)}
                id={`category-card-${opt.id}`}
                className={`w-full text-left p-4 sm:p-5 rounded-[22px] bg-white/45 backdrop-blur-md border transition-all duration-300 relative select-none cursor-pointer overflow-hidden group shadow-premium ${
                  isSelected
                    ? 'border-[#f37b9b]/50'
                    : 'border-white/20 hover:border-[#f37b9b]/20'
                }`}
                style={isSelected ? {
                  boxShadow: `0 16px 32px -10px ${opt.glowColor}, inset 0 0 0 1px rgba(255,255,255,0.4)`
                } : {
                  boxShadow: '0 12px 30px -15px rgba(62,42,42,0.08), inset 0 0 0 1px rgba(255,255,255,0.4)'
                }}
              >
                {/* Visual Glow Overlay on Selected Card */}
                <div 
                  className={`absolute inset-0 bg-gradient-to-r ${opt.colorClass} opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none`}
                />
                
                {/* Active Highlight Layer */}
                <AnimatePresence>
                  {isSelected && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.25 }}
                      className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent pointer-events-none"
                    />
                  )}
                </AnimatePresence>

                <div className="flex items-center gap-4 relative z-10">
                  {/* Visual Icon Container with elegant scale & rotation animation */}
                  <motion.div 
                    animate={isSelected ? { 
                      scale: 1.06, 
                      rotate: [0, -4, 4, 0] 
                    } : { 
                      scale: 1, 
                      rotate: 0 
                    }}
                    transition={{ duration: 0.35 }}
                    className={`relative overflow-hidden flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-[14px] shrink-0 transition-all shadow-sm ${
                      isSelected ? opt.iconSelectedBg : opt.iconBg
                    }`}
                  >
                    <AssetRenderer asset={categoryIcon} className={`w-5 h-5 ${isSelected ? 'animate-pulse' : ''}`} />
                  </motion.div>

                  {/* Content Block */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-display font-bold text-[15px] sm:text-base text-brand-dark tracking-tight leading-none">
                        {opt.title}
                      </h3>
                      
                      {/* Premium elegant tag label */}
                      <span className="inline-flex items-center gap-1 text-[9px] font-display font-bold px-2 py-0.5 sm:px-2.5 sm:py-0.5 rounded-full bg-[#f37b9b]/12 backdrop-blur-md text-[#e43b6b] border border-[#f37b9b]/25 shadow-sm tracking-wide shrink-0">
                        <opt.badgeIcon className="w-2.5 h-2.5 shrink-0" strokeWidth={2.5} />
                        {opt.badge}
                      </span>
                    </div>
                    
                    <p className="font-sans text-[11px] sm:text-[12px] text-brand-dark/70 mt-1.5 leading-relaxed">
                      {opt.description}
                    </p>
                  </div>

                  {/* Elegant Radio Check indicator with micro-glow & bounce */}
                  <div className="shrink-0 flex items-center justify-center pl-1">
                    <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all duration-300 ${
                      isSelected 
                        ? 'bg-[#f37b9b] border-[#f37b9b] shadow-[0_0_8px_rgba(220,151,143,0.45)]' 
                        : 'border-brand-dark/15 bg-white/50'
                    }`}>
                      <AnimatePresence>
                        {isSelected && (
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
                  </div>
                </div>
              </button>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
