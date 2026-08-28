/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';

interface ProgressBarProps {
  currentStep: number; // 1 to 6
  totalSteps?: number;
}

export default function ProgressBar({ currentStep, totalSteps = 6 }: ProgressBarProps) {
  const activeStep = Math.max(1, Math.min(currentStep, totalSteps));
  const percentage = ((activeStep - 1) / (totalSteps - 1)) * 100;

  return (
    <div className="w-full max-w-sm mx-auto px-2 py-1 select-none" id="progress-bar-component">
      {/* Visual step indicators */}
      <div className="relative flex items-center justify-between">
        {/* Background Track Line (Thinner, extremely elegant) */}
        <div className="absolute left-1.5 right-1.5 top-1/2 -translate-y-1/2 h-[1px] bg-brand-dark/10 rounded-full z-0"></div>
        
        {/* Fill Line with ultra-smooth spring transition */}
        <motion.div 
          className="absolute left-1.5 top-1/2 -translate-y-1/2 h-[1px] bg-[#f37b9b] rounded-full z-0"
          initial={{ width: '0%' }}
          animate={{ width: `${percentage}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        />

        {/* Step circles (Slightly smaller, refined minimalist size) */}
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < activeStep;
          const isActive = stepNumber === activeStep;

          return (
            <div key={stepNumber} className="relative z-10">
              <motion.div 
                initial={false}
                animate={isActive ? {
                  scale: 1.1,
                  backgroundColor: '#f37b9b',
                  color: '#ffffff',
                  boxShadow: '0 4px 10px rgba(243,123,155,0.4)',
                } : isCompleted ? {
                  scale: 0.95,
                  backgroundColor: '#f37b9b',
                  color: '#ffffff',
                  boxShadow: '0 2px 6px rgba(197,160,89,0.2)',
                } : {
                  scale: 0.85,
                  backgroundColor: '#ffffff',
                  color: '#3E2A2A',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                }}
                transition={{ type: 'spring', stiffness: 150, damping: 16 }}
                className={`flex items-center justify-center w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-full font-display text-[9.5px] sm:text-[10px] font-black border ${
                  isActive 
                    ? 'border-white/20' 
                    : isCompleted 
                      ? 'border-white/10' 
                      : 'border-brand-pink-light/20'
                }`}
              >
                {stepNumber}
              </motion.div>

              {/* Halo ring around active step */}
              {isActive && (
                <motion.div 
                  layoutId="activeStepHalo"
                  className="absolute -inset-0.5 rounded-full border border-[#f37b9b]/30 -z-10 pointer-events-none"
                  transition={{ type: 'spring', stiffness: 150, damping: 16 }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Subtitle Label with tighter layout */}
      <p className="text-center text-[9px] sm:text-[9.5px] font-display font-black text-brand-dark/40 tracking-widest uppercase mt-2">
        Paso {activeStep} de {totalSteps}
      </p>
    </div>
  );
}
