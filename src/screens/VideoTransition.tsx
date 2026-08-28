/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'motion/react';
import { useAssets } from '../context/AssetContext';

interface VideoTransitionProps {
  onComplete: () => void;
}

export default function VideoTransition({ onComplete }: VideoTransitionProps) {
  const { getIntroVideo } = useAssets();
  const introVideoSrc = getIntroVideo();
  const [dots, setDots] = useState('.');
  const [isExiting, setIsExiting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Animating dots: "Preparando tu cotización.", "Preparando tu cotización..", "Preparando tu cotización..."
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev === '...' ? '.' : prev + '.'));
    }, 600);
    return () => clearInterval(interval);
  }, []);

  // Safety/fallback timeout: If the video fails to load, is blocked from autoplaying, or doesn't play,
  // we automatically progress to Step 1 after 4.5 seconds so we never block the user interface.
  useEffect(() => {
    const fallbackTimeout = setTimeout(() => {
      handleTransitionEnd();
    }, 4500);

    return () => clearTimeout(fallbackTimeout);
  }, []);

  const handleTransitionEnd = () => {
    if (isExiting) return;
    setIsExiting(true);
    // 300ms fadeout animation before calling onComplete
    setTimeout(() => {
      onComplete();
    }, 300);
  };

  return (
    <motion.div
      className="absolute inset-0 z-[100] bg-[#f9c4b5] flex flex-col items-center justify-center p-6 text-center select-none"
      initial={{ opacity: 0 }}
      animate={isExiting ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto">
        {/* Transparent Video Element: occupying 98% width on mobile, perfectly centered with zero containers or borders */}
        <div className="w-[98%] sm:w-[92%] max-w-[390px] flex items-center justify-center">
          <video
            ref={videoRef}
            src={introVideoSrc}
            autoPlay
            muted
            playsInline
            controls={false}
            onEnded={handleTransitionEnd}
            className="w-full h-auto max-h-[58vh] object-contain bg-transparent pointer-events-none"
            preload="auto"
          />
        </div>

        {/* Loading text below the video - 18-24px separation (mt-5 = 20px) */}
        <div className="mt-5">
          <p className="text-[11px] sm:text-[12px] font-display font-semibold text-[#e43b6b] tracking-widest uppercase select-none animate-pulse">
            Preparando tu cotización{dots}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

