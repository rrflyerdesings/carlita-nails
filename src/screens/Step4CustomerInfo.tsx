/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, User, Phone, Info, ChevronDown } from 'lucide-react';
import { PHONE_COUNTRIES, parseStoredPhone, formatPhone } from '../utils/phoneCountries';

interface Step4CustomerInfoProps {
  nombre: string;
  telefono: string;
  onChangeNombre: (name: string) => void;
  onChangeTelefono: (phone: string) => void;
  nextStep: () => void;
  prevStep: () => void;
}

export default function Step4CustomerInfo({
  nombre = '',
  telefono = '',
  onChangeNombre,
  onChangeTelefono,
  nextStep,
  prevStep,
}: Step4CustomerInfoProps) {
  const [touched, setTouched] = useState(false);
  const nombreStr = nombre || '';
  const isValid = nombreStr.trim().length >= 2;

  // Split the stored "+591 78548482"-style string into a country + local number once,
  // then keep them as local state so switching the flag doesn't lose what was typed.
  const [{ country, localNumber }, setPhoneParts] = useState(() => parseStoredPhone(telefono || ''));
  const [showCountryMenu, setShowCountryMenu] = useState(false);

  const handleCountryChange = (newCountry: typeof country) => {
    setPhoneParts({ country: newCountry, localNumber });
    onChangeTelefono(formatPhone(newCountry, localNumber));
    setShowCountryMenu(false);
  };

  const handleLocalNumberChange = (value: string) => {
    setPhoneParts({ country, localNumber: value });
    onChangeTelefono(formatPhone(country, value));
  };

  const handleContinue = () => {
    setTouched(true);
    if (isValid) {
      nextStep();
    }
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
      className="space-y-4.5 select-none" 
      id="step-4-customer-info"
    >
      {/* Back navigation & Header */}
      <div className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={prevStep}
          id="btn-customer-info-back"
          className="p-3 rounded-2xl border border-white/20 bg-white/45 text-brand-dark/80 hover:bg-white/80 hover:shadow-premium cursor-pointer active:scale-[0.92] transition-all shrink-0 backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </button>
        <div className="min-w-0">
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#f37b9b]">
            Tus datos
          </span>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-tight">
            Información de contacto
          </h2>
        </div>
      </div>

      {/* Form Area */}
      <div className="space-y-4 px-0.5" id="customer-info-form">
        
        {/* Nombre completo */}
        <motion.div variants={itemVariants} className="space-y-1.5">
          <label 
            htmlFor="input-full-name" 
            className="block text-xs font-display font-bold text-brand-dark/75 uppercase tracking-wider pl-1.5"
          >
            Nombre completo <span className="text-[#f37b9b] font-black">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#f37b9b]">
              <User className="w-4.5 h-4.5 stroke-[2.2]" />
            </div>
            <input
              type="text"
              id="input-full-name"
              placeholder="Escribe tu nombre completo"
              value={nombreStr}
              onChange={(e) => onChangeNombre(e.target.value)}
              onBlur={() => setTouched(true)}
              className={`w-full min-h-[52px] pl-12 pr-4 bg-white/50 backdrop-blur-sm border rounded-[18px] font-sans text-sm text-brand-dark placeholder-brand-dark/50 transition-all duration-300 outline-none ${
                touched && !isValid
                  ? 'border-rose-400 focus:border-rose-500 focus:shadow-[0_0_12px_rgba(244,63,94,0.15)] bg-rose-50/10'
                  : 'border-white/20 focus:border-[#f37b9b] focus:bg-white/90 focus:shadow-[0_0_14px_rgba(220,151,143,0.25)]'
              }`}
              style={{
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.4), 0 4px 12px -4px rgba(62,42,42,0.04)'
              }}
            />
          </div>
          <AnimatePresence>
            {touched && !isValid && (
              <motion.p 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-[11px] font-sans font-medium text-rose-500 pl-1.5 leading-tight"
              >
                Por favor escribe tu nombre completo para continuar.
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Teléfono */}
        <motion.div variants={itemVariants} className="space-y-1.5">
          <div className="flex justify-between items-center pl-1.5 pr-1.5">
            <label 
              htmlFor="input-phone" 
              className="block text-xs font-display font-bold text-brand-dark/75 uppercase tracking-wider"
            >
              Teléfono
            </label>
            <span className="text-[10px] font-display font-bold text-brand-dark/40 tracking-wide uppercase">
              Opcional
            </span>
          </div>
          <div className="relative flex gap-2">
            {/* Country/flag selector */}
            <div className="relative shrink-0">
              <button
                type="button"
                id="input-phone-country"
                onClick={() => setShowCountryMenu((v) => !v)}
                className="h-[52px] flex items-center gap-1 pl-3.5 pr-2 bg-white/50 backdrop-blur-sm border border-white/20 rounded-[18px] font-sans text-sm text-brand-dark outline-none focus:border-[#f37b9b] cursor-pointer transition-all duration-300"
                style={{
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.4), 0 4px 12px -4px rgba(62,42,42,0.04)'
                }}
              >
                <span className="text-lg leading-none">{country.flag}</span>
                <span className="text-xs font-bold text-brand-dark/70">+{country.dialCode}</span>
                <ChevronDown className="w-3.5 h-3.5 text-brand-dark/40" />
              </button>

              <AnimatePresence>
                {showCountryMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowCountryMenu(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-[58px] left-0 z-20 w-56 bg-white rounded-2xl shadow-premium-lg border border-white/40 overflow-hidden"
                    >
                      {PHONE_COUNTRIES.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleCountryChange(c)}
                          className={`w-full flex items-center gap-2.5 px-4 py-3 text-left cursor-pointer hover:bg-[#f37b9b]/10 transition-colors ${
                            c.code === country.code ? 'bg-[#f37b9b]/10' : ''
                          }`}
                        >
                          <span className="text-lg leading-none">{c.flag}</span>
                          <span className="text-xs font-sans text-brand-dark flex-1">{c.name}</span>
                          <span className="text-xs font-bold text-brand-dark/50">+{c.dialCode}</span>
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Local number input */}
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#f37b9b]">
                <Phone className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <input
                type="tel"
                id="input-phone"
                placeholder="Ej. 8123 4567"
                value={localNumber}
                onChange={(e) => handleLocalNumberChange(e.target.value)}
                className="w-full min-h-[52px] pl-12 pr-4 bg-white/50 backdrop-blur-sm border border-white/20 rounded-[18px] font-sans text-sm text-brand-dark placeholder-brand-dark/50 transition-all duration-300 outline-none focus:border-[#f37b9b] focus:bg-white/90 focus:shadow-[0_0_14px_rgba(220,151,143,0.25)]"
                style={{
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.4), 0 4px 12px -4px rgba(62,42,42,0.04)'
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* Security disclaimer */}
        <motion.div 
          variants={itemVariants}
          className="flex gap-3 p-4 bg-white/45 backdrop-blur-md rounded-[22px] border border-white/25 shadow-premium"
        >
          <Info className="w-4 h-4 text-[#f37b9b] shrink-0 mt-0.5" />
          <p className="text-[11px] text-brand-dark/70 leading-relaxed font-sans">
            Tus datos no se almacenan en internet ni en servidores. Solo se utilizarán para generar el mensaje que enviarás por WhatsApp.
          </p>
        </motion.div>
      </div>

      {/* Button Action */}
      <motion.div variants={itemVariants} className="pt-2">
        <div className="relative group">
          <div className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-[#f37b9b] to-[#f37b9b] opacity-0 blur-lg transition-all duration-500 pointer-events-none ${
            isValid ? 'group-hover:opacity-30' : ''
          }`} />
          <button
            type="button"
            onClick={handleContinue}
            id="btn-customer-continue"
            className={`w-full min-h-[56px] rounded-2xl font-display font-semibold text-base tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
              isValid
                ? 'bg-gradient-to-r from-[#f37b9b] via-[#ef6b8e] to-[#e8547e] text-white shadow-premium hover:shadow-premium-lg hover:scale-[1.01] active:scale-[0.97]'
                : 'bg-brand-pink-light/40 text-brand-dark/30 cursor-not-allowed border border-white/20'
            }`}
          >
            <span>Continuar</span>
            <ArrowRight className="w-4.5 h-4.5 stroke-[2.5]" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
