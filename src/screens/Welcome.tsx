/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gem, ArrowRight, Instagram, Images, Star } from 'lucide-react';
import Logo from '../components/Logo';
import { CONFIG } from '../config/config';
import { useAssets } from '../context/AssetContext';

interface WelcomeProps {
  onStart: () => void;
  onOpenGallery: () => void;
  onOpenReviews: () => void;
}

// Official minimalist TikTok SVG styled matching Lucide's strokes
const Tiktok = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

// Elegant 4-pointed sparkle icon for background ambience and micro-interactions
const DecorativeSparkle = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg" 
    className={`w-4 h-4 text-[#f37b9b] ${className}`}
    style={style}
  >
    <path 
      d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z" 
      fill="currentColor" 
    />
  </svg>
);

interface SocialButtonProps {
  icon: React.ReactNode;
  label: string;
  url?: string;
  onAction?: () => void;
  ariaLabel: string;
}

function SocialButton({ icon, label, url, onAction, ariaLabel }: SocialButtonProps) {
  const [ripples, setRipples] = React.useState<{ id: number; x: number; y: number }[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();

    setRipples((prev) => [...prev, { id, x, y }]);

    if (onAction) {
      onAction();
    } else if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      console.log(`Modo de prueba: Abriendo ${label} (enlace no configurado)`);
    }
  };

  // Clean ripple queue
  React.useEffect(() => {
    if (ripples.length > 0) {
      const timer = setTimeout(() => {
        setRipples((prev) => prev.slice(1));
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [ripples]);

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      whileHover={{ scale: 1.04, y: -0.5 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 450, damping: 14 }}
      className="relative overflow-hidden flex-1 flex items-center justify-center gap-1.5 h-10 px-2 rounded-xl bg-white/55 hover:bg-white/75 border border-white/50 text-brand-dark hover:border-brand-pink/30 hover:shadow-[0_4px_12px_rgba(212,140,140,0.18)] shadow-[0_2px_8px_rgba(212,140,140,0.06)] cursor-pointer transition-all duration-300"
    >
      {/* Light soft pink glow gradient on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#f37b9b]/5 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      <span className="relative z-10 flex items-center gap-1 font-sans font-bold text-[10.5px] sm:text-xs text-brand-dark/90 tracking-wide select-none whitespace-nowrap">
        <span className="opacity-95 text-[#f37b9b] shrink-0">{icon}</span>
        {label}
      </span>

      {/* Ripple Animation */}
      {ripples.map((ripple) => (
        <motion.span
          key={ripple.id}
          initial={{ scale: 0, opacity: 0.55 }}
          animate={{ scale: 7, opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="absolute bg-[#f37b9b]/30 rounded-full pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            x: '-50%',
            y: '-50%',
            width: 30,
            height: 30,
          }}
        />
      ))}
    </motion.button>
  );
}

export default function Welcome({ onStart, onOpenGallery, onOpenReviews }: WelcomeProps) {
  const { getSocialLinks } = useAssets();
  const socialLinks = getSocialLinks();
  const [isShining, setIsShining] = React.useState(false);
  const [isTouchActive, setIsTouchActive] = React.useState(false);
  const [isTransitioning, setIsTransitioning] = React.useState(false);
  const [ripples, setRipples] = React.useState<{ id: number; x: number; y: number }[]>([]);

  // Trigger initial elegant shine sweep automatically after entrance delay
  React.useEffect(() => {
    const shineTimer = setTimeout(() => {
      setIsShining(true);
    }, 500);

    const shineEndTimer = setTimeout(() => {
      setIsShining(false);
    }, 1200);

    return () => {
      clearTimeout(shineTimer);
      clearTimeout(shineEndTimer);
    };
  }, []);

  // Premium Logo Touch Interaction
  const handleLogoTouch = () => {
    if (isShining || isTouchActive) return;
    setIsShining(true);
    setIsTouchActive(true);
    
    // Automatically reset shine and touch active state
    setTimeout(() => {
      setIsShining(false);
    }, 700);
    setTimeout(() => {
      setIsTouchActive(false);
    }, 500);
  };

  // Button Click handler with transition sequence mimicking native iOS
  const handleButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isTransitioning) return;
    
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();

    setRipples((prev) => [...prev, { id, x, y }]);
    setIsTransitioning(true);
    
    // Begin quotation instantly
    onStart();
  };

  // Clean ripple queue
  React.useEffect(() => {
    if (ripples.length > 0) {
      const timer = setTimeout(() => {
        setRipples((prev) => prev.slice(1));
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [ripples]);

  // Clean, modern iOS-style entrance variants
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
    hidden: { opacity: 0, y: 12, scale: 0.99 },
    show: { 
      opacity: 1, 
      y: 0, 
      scale: 1,
      transition: { 
        type: 'spring',
        stiffness: 120,
        damping: 20,
      } 
    },
  };

  return (
    <div 
      className={`flex flex-col items-center justify-between min-h-[82vh] md:min-h-[75vh] px-5 py-3 text-center select-none relative overflow-hidden transition-all duration-500 ${
        isTransitioning ? 'opacity-80 scale-[0.985] blur-[0.5px]' : 'opacity-100'
      }`}
      id="welcome-screen"
    >
      {/* Background Depth with Soft Shimmer (No large elements, keeping it minimal and elegant) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#e8b7ae] via-[#ecd0c9] to-[#e8b7ae] opacity-100 -z-10 pointer-events-none" />
      <div className="absolute top-[8%] left-[10%] w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[25%] right-[8%] w-56 h-56 rounded-full bg-[#f1d0ca]/30 blur-3xl pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '6s' }} />

      {/* Floating minimalist sparkle stars */}
      <div className="absolute inset-0 pointer-events-none -z-5 overflow-hidden opacity-60">
        <DecorativeSparkle className="absolute top-[12%] right-[16%] w-4.5 h-4.5 animate-pulse" style={{ animationDuration: '4s' }} />
        <DecorativeSparkle className="absolute top-[45%] left-[10%] w-3 h-3 animate-pulse" style={{ animationDuration: '5s' }} />
        <DecorativeSparkle className="absolute bottom-[38%] right-[12%] w-4 h-4 animate-pulse" style={{ animationDuration: '3.5s' }} />
        <DecorativeSparkle className="absolute bottom-[22%] left-[14%] w-3.5 h-3.5 animate-pulse" style={{ animationDuration: '6s' }} />
      </div>

      {/* Main content wrapper with tighter padding for perfect composition */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex-1 flex flex-col items-center justify-center w-full max-w-sm space-y-5 my-auto pb-2"
      >
        {/* Logo Section with highly refined Halo & microinteractions */}
        <motion.div 
          variants={itemVariants}
          className="relative flex items-center justify-center p-2 cursor-pointer touch-none"
          onClick={handleLogoTouch}
          whileHover={{ scale: 1.01 }}
          animate={isTouchActive ? {
            scale: 1.02,
            filter: 'drop-shadow(0 10px 25px rgba(220,151,143,0.3))',
          } : {
            scale: 1,
            filter: 'drop-shadow(0 4px 12px rgba(220,151,143,0.15))',
          }}
          transition={{ type: 'spring', stiffness: 140, damping: 20 }}
        >
          {/* Extremely elegant and ultra-subtle lighting glow (Halo) */}
          <div className="absolute inset-0 rounded-full border border-white/5 scale-[1.01] pointer-events-none" />
          <motion.div 
            className="absolute -inset-4 rounded-full bg-gradient-to-tr from-[#f37b9b]/4 via-white/5 to-[#f37b9b]/4 blur-3xl pointer-events-none"
            animate={{ 
              scale: isTouchActive ? 1.12 : 1,
              opacity: isTouchActive ? 0.8 : 0.5,
            }}
            transition={{ duration: 0.4 }}
          />

          {/* Micro-sparkle stars blooming around logo on interaction */}
          <AnimatePresence>
            {isTouchActive && (
              <>
                <motion.div 
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{ opacity: 0.9, scale: 1, x: -62, y: -62 }}
                  exit={{ opacity: 0, scale: 0 }}
                  className="absolute z-30"
                  transition={{ type: 'spring', stiffness: 90, damping: 15 }}
                >
                  <DecorativeSparkle className="w-4 h-4 text-white filter drop-shadow-md" />
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{ opacity: 0.9, scale: 1, x: 68, y: -48 }}
                  exit={{ opacity: 0, scale: 0 }}
                  className="absolute z-30"
                  transition={{ type: 'spring', stiffness: 100, damping: 14 }}
                >
                  <DecorativeSparkle className="w-3.5 h-3.5 text-white filter drop-shadow-md" />
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{ opacity: 0.9, scale: 1, x: -58, y: 58 }}
                  exit={{ opacity: 0, scale: 0 }}
                  className="absolute z-30"
                  transition={{ type: 'spring', stiffness: 95, damping: 16 }}
                >
                  <DecorativeSparkle className="w-3 h-3 text-white filter drop-shadow-md" />
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                  animate={{ opacity: 0.9, scale: 1, x: 54, y: 64 }}
                  exit={{ opacity: 0, scale: 0 }}
                  className="absolute z-30"
                  transition={{ type: 'spring', stiffness: 110, damping: 15 }}
                >
                  <DecorativeSparkle className="w-4 h-4 text-white filter drop-shadow-md" />
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Logo Container - Expanded +8-10% dynamically while maintaining responsive constraints */}
          <div className="relative overflow-hidden rounded-full p-2 bg-white/5 backdrop-blur-[1px] transition-shadow duration-300 shadow-premium max-w-full">
            <Logo size="lg" className="!w-[285px] !h-[285px] sm:!w-[315px] sm:!h-[315px] max-w-full max-h-full object-contain" />
            
            {/* Glossy sweep shine overlay (Premium high-end look) */}
            <AnimatePresence>
              {isShining && (
                <motion.div
                  initial={{ x: '-160%' }}
                  animate={{ x: '160%' }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
                  className="absolute inset-0 z-20 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12 pointer-events-none"
                />
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Title and Subtitle Block (Compact and balanced) */}
        <div className="space-y-2.5 px-3">
          {/* Main Title - Premium Typography designed to fit exactly on 1 line */}
          <motion.h1 
            variants={itemVariants}
            className="font-display font-extrabold text-[1.25rem] xs:text-[1.4rem] sm:text-[1.65rem] md:text-[1.75rem] text-brand-dark tracking-tight leading-none whitespace-nowrap filter drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]"
          >
            {CONFIG.mensajes.bienvenida}
          </motion.h1>

          {/* Subtitle - Crisp, premium, no quotation marks, limited to max 2 lines */}
          <motion.p 
            variants={itemVariants}
            className="font-sans text-[13px] sm:text-[13.5px] text-brand-dark/75 leading-relaxed max-w-[285px] sm:max-w-[315px] mx-auto filter drop-shadow-[0_1px_0.5px_rgba(255,255,255,0.2)]"
          >
            Cotiza tu servicio a domicilio, conoce el precio estimado y solicita tu cita en menos de un minuto.
          </motion.p>
        </div>

        {/* Call to Action Frame */}
        <motion.div 
          variants={itemVariants}
          className="w-full max-w-[310px] space-y-4 pt-1.5"
        >
          {/* Premium iOS-style Button */}
          <div className="relative group">
            {/* Backdrop Glow */}
            <div className="absolute -inset-0.5 rounded-2xl bg-[#f37b9b] opacity-30 blur-lg group-hover:opacity-45 transition-all duration-500" />

            <button
              type="button"
              onClick={handleButtonClick}
              id="btn-start-quoting"
              className="group relative w-full min-h-[58px] rounded-2xl bg-[#f37b9b] text-white font-display font-semibold text-base tracking-wide border border-white/20 hover:shadow-[0_14px_30px_-6px_rgba(243,123,155,0.6)] shadow-[0_10px_24px_-8px_rgba(243,123,155,0.45)] transition-all duration-300 active:scale-[0.965] overflow-hidden flex items-center justify-center gap-2 cursor-pointer backdrop-blur-md"
            >
              {/* Soft glass highlight gloss */}
              <div className="absolute inset-0 bg-white/5 opacity-40 group-hover:opacity-10 transition-opacity duration-300 pointer-events-none" />
              
              {/* Shine sweep effect on hover */}
              <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

              <span className="relative z-10 flex items-center gap-2 select-none">
                <Gem className="w-4 h-4" />
                Comenzar cotización
                <ArrowRight className="w-4.5 h-4.5 group-hover:translate-x-1.5 transition-transform duration-300 ease-out" />
              </span>

              {/* Advanced Ripple Canvas */}
              {ripples.map((ripple) => (
                <motion.span
                  key={ripple.id}
                  initial={{ scale: 0, opacity: 0.6 }}
                  animate={{ scale: 8, opacity: 0 }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                  className="absolute bg-white/30 rounded-full pointer-events-none"
                  style={{
                    left: ripple.x,
                    top: ripple.y,
                    x: '-50%',
                    y: '-50%',
                    width: 40,
                    height: 40,
                  }}
                />
              ))}
            </button>
          </div>

          {/* Compact Gallery, Reseñas, TikTok and Instagram buttons */}
          {(!socialLinks?.hideGallery || !socialLinks?.hideSocial) && (
            <div className="flex gap-2 w-full items-center justify-between">
              {!socialLinks?.hideGallery && (
                <SocialButton
                  icon={<Images className="w-3.5 h-3.5" />}
                  label="Galería"
                  onAction={onOpenGallery}
                  ariaLabel="Abrir galería de diseños de Carlita Nails"
                />
              )}
              <SocialButton
                icon={<Star className="w-3.5 h-3.5" />}
                label="Reseñas"
                onAction={onOpenReviews}
                ariaLabel="Ver reseñas de Carlita Nails"
              />
              {!socialLinks?.hideSocial && (
                <>
                  <SocialButton
                    icon={<Tiktok className="w-3.5 h-3.5" />}
                    label="TikTok"
                    url={socialLinks?.tiktok || ""}
                    ariaLabel="Abrir TikTok de Carlita Nails"
                  />
                  <SocialButton
                    icon={<Instagram className="w-3.5 h-3.5" />}
                    label="Instagram"
                    url={socialLinks?.instagram || ""}
                    ariaLabel="Abrir Instagram de Carlita Nails"
                  />
                </>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
