/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Camera } from 'lucide-react';

interface Step5ReferencePhotosProps {
  images: string[];
  onChangeImages: (images: string[]) => void;
  nextStep: () => void;
  prevStep: () => void;
}

export default function Step5ReferencePhotos({
  nextStep,
  prevStep,
}: Step5ReferencePhotosProps) {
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
      id="step-5-reference-photos"
    >
      {/* Back navigation & Header */}
      <div className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={prevStep}
          id="btn-reference-photos-back"
          className="p-3 rounded-2xl border border-white/20 bg-white/45 text-brand-dark/80 hover:bg-white/80 hover:shadow-premium cursor-pointer active:scale-[0.92] transition-all shrink-0 backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </button>
        <div className="min-w-0">
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#f37b9b]">
            Fotos de referencia
          </span>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-tight">
            ¿Tienes un diseño de ejemplo?
          </h2>
        </div>
      </div>

      {/* Information Card */}
      <motion.div 
        variants={itemVariants} 
        className="relative overflow-hidden rounded-[24px] border border-white/40 bg-white/45 backdrop-blur-md p-6 sm:p-7 text-center shadow-premium space-y-4"
        style={{
          boxShadow: '0 12px 30px -15px rgba(62,42,42,0.06), inset 0 0 0 1px rgba(255,255,255,0.4)'
        }}
      >
        {/* Decorative subtle background blurs */}
        <div className="absolute -right-12 -top-12 w-28 h-28 rounded-full bg-[#f37b9b]/10 blur-xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-28 h-28 rounded-full bg-[#f37b9b]/10 blur-xl pointer-events-none" />

        <div className="mx-auto flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-[#f37b9b]/10 to-[#f37b9b]/15 text-[#f37b9b] shadow-xs">
          <Camera className="w-6 h-6 stroke-[2]" />
        </div>

        <div className="space-y-2">
          <h3 className="font-display font-extrabold text-base sm:text-lg text-brand-dark flex items-center justify-center gap-1.5">
            📷 ¿Tienes una foto de referencia?
          </h3>
          <p className="font-sans text-xs sm:text-sm text-brand-dark/85 leading-relaxed max-w-md mx-auto">
            Después de enviar tu solicitud por WhatsApp, podrás enviarle tus imágenes directamente a Carlita en el mismo chat.
          </p>
        </div>
      </motion.div>

      {/* Button Action */}
      <motion.div variants={itemVariants} className="pt-2">
        <div className="relative group">
          <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-[#f37b9b] to-[#f37b9b] opacity-0 blur-lg transition-all duration-500 group-hover:opacity-30 pointer-events-none" />
          <button
            type="button"
            onClick={nextStep}
            id="btn-photos-continue"
            className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-[#f37b9b] via-[#ef6b8e] to-[#e8547e] text-white font-display font-semibold text-base tracking-wide shadow-premium hover:shadow-premium-lg hover:scale-[1.01] active:scale-[0.97] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Ver resumen</span>
            <ArrowRight className="w-4.5 h-4.5 stroke-[2.5]" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
