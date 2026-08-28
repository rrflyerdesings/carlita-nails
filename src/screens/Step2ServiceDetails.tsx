/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppState, FlowType, RellenoState } from '../types';
import { CONFIG, Service } from '../config/config';
import ServiceCard from '../components/ServiceCard';
import { ArrowLeft, ArrowRight, Sparkles, Check, HelpCircle } from 'lucide-react';
import { useAssets } from '../context/AssetContext';
import AssetRenderer from '../components/AssetRenderer';
import { formatCurrency } from '../utils/currency';

interface Step2ServiceDetailsProps {
  category: FlowType;
  selectedService: Service | null;
  retiroPrevio: boolean | null;
  rellenoDetalles: RellenoState;
  onSelectService: (service: Service) => void;
  onSetRetiroPrevio: (needsRetiro: boolean) => void;
  onSelectRellenoDetalles: (updater: (prev: RellenoState) => RellenoState) => void;
  nextStep: () => void;
  prevStep: () => void;
}

export default function Step2ServiceDetails({
  category,
  selectedService,
  retiroPrevio,
  rellenoDetalles,
  onSelectService,
  onSetRetiroPrevio,
  onSelectRellenoDetalles,
  nextStep,
  prevStep,
}: Step2ServiceDetailsProps) {
  const { getServices, getRetiroPrevio, getRetiroPrevioIcon, getCategories } = useAssets();
  const retiroPrevioConfig = getRetiroPrevio();
  const [clickPending, setClickPending] = React.useState<string | null>(null);

  const categoryMeta = getCategories().find((c) => c.id === category);
  const isRelleno = categoryMeta?.tipo === 'relleno';

  // Ask first whether a prior removal is needed before showing designs, if this category opted into it
  const showRetiroPrevioQuestion = !isRelleno && !!categoryMeta?.preguntaRetiroPrevio && retiroPrevio === null;

  // Filter services by active category
  const filteredServices = getServices().filter(
    (s) => s.categoria === category && s.activo
  );

  // Check if current step is valid for progressing (only relevant to 'relleno' or manually)
  const isValid = () => {
    if (isRelleno) {
      return (
        !!rellenoDetalles.tipoId &&
        !!rellenoDetalles.reparacionesId &&
        !!rellenoDetalles.cambioDisenoId
      );
    }
    return !!selectedService;
  };

  // Microinteraction: on click service, auto-advance for single selections
  const handleServiceClick = (service: Service) => {
    if (clickPending) return;
    setClickPending(service.id);
    onSelectService(service);

    setTimeout(() => {
      nextStep();
      setClickPending(null);
    }, 450);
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
    <div className="space-y-5 select-none" id="step-2-service-details">
      {/* Back navigation & Header (compact and elegant) */}
      <div className="flex items-center gap-3 px-1">
        <button
          type="button"
          onClick={prevStep}
          id="btn-service-details-back"
          className="p-3 rounded-2xl border border-white/20 bg-white/45 text-brand-dark/80 hover:bg-white/80 hover:shadow-premium cursor-pointer active:scale-[0.92] transition-all shrink-0 backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
        </button>
        <div className="min-w-0">
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#f37b9b]">
            {categoryMeta?.nombre || 'Servicio'}
          </span>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-brand-dark tracking-tight leading-tight truncate">
            {showRetiroPrevioQuestion
              ? '¿Cómo están tus uñas?'
              : categoryMeta?.tituloDetalle || 'Selecciona una opción'}
          </h2>
        </div>
      </div>

      {/* Preliminary question: does the client need a removal before the new set? */}
      {showRetiroPrevioQuestion && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-3.5 px-0.5"
          id="retiro-previo-question"
        >
          <motion.div
            variants={itemVariants}
            className="relative overflow-hidden bg-white/45 backdrop-blur-md p-4 sm:p-5 rounded-[22px] border border-white/25 shadow-premium flex items-start gap-3"
          >
            <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-[#f37b9b]/10 blur-2xl pointer-events-none" />
            <div className="relative shrink-0 w-9 h-9 rounded-full bg-[#f37b9b]/12 text-[#f37b9b] flex items-center justify-center">
              <HelpCircle className="w-4.5 h-4.5" strokeWidth={2.2} />
            </div>
            <p className="relative font-sans text-sm text-brand-dark/85 leading-relaxed pt-1">
              {retiroPrevioConfig.pregunta}
            </p>
          </motion.div>

          <motion.button
            variants={itemVariants}
            type="button"
            onClick={() => onSetRetiroPrevio(false)}
            className="group w-full text-left p-4 rounded-2xl border border-white/20 bg-white/45 hover:border-[#f37b9b]/30 hover:bg-white/60 transition-all duration-300 cursor-pointer active:scale-[0.985] flex items-center gap-3.5"
          >
            <div className="relative overflow-hidden shrink-0 w-11 h-11 rounded-[14px] bg-[#f37b9b]/10 text-[#f37b9b] flex items-center justify-center transition-transform group-hover:scale-105">
              <AssetRenderer asset={getRetiroPrevioIcon('no')} className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-sm text-brand-dark">{retiroPrevioConfig.opcionNo}</p>
              <p className="font-sans text-[11px] text-brand-dark/60 mt-0.5">Sin costo adicional.</p>
            </div>
            <div className="shrink-0 w-4.5 h-4.5 rounded-full border border-brand-dark/15 group-hover:border-[#f37b9b]/50 transition-colors" />
          </motion.button>

          <motion.button
            variants={itemVariants}
            type="button"
            onClick={() => onSetRetiroPrevio(true)}
            className="group w-full text-left p-4 rounded-2xl border border-white/20 bg-white/45 hover:border-[#f37b9b]/30 hover:bg-white/60 transition-all duration-300 cursor-pointer active:scale-[0.985] flex items-center gap-3.5"
          >
            <div className="relative overflow-hidden shrink-0 w-11 h-11 rounded-[14px] bg-[#f37b9b] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(243,123,155,0.35)] transition-transform group-hover:scale-105">
              <AssetRenderer asset={getRetiroPrevioIcon('si')} className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display font-bold text-sm text-brand-dark">{retiroPrevioConfig.opcionSi}</p>
              <p className="font-sans text-[11px] text-brand-dark/60 mt-0.5">Se agrega antes de tu nuevo set.</p>
            </div>
            <span translate="no" className="notranslate font-display font-bold text-sm text-[#f37b9b] shrink-0">
              {`+${formatCurrency(retiroPrevioConfig.precio)}`}
            </span>
          </motion.button>
        </motion.div>
      )}

      {/* Render based on Category */}
      {!showRetiroPrevioQuestion && !isRelleno && (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-3 px-0.5" 
          id="services-cards-grid"
        >
          {filteredServices.map((service) => (
            <motion.div key={service.id} variants={itemVariants}>
              <ServiceCard
                id={service.id}
                nombre={service.nombre}
                precio={service.precio}
                descripcion={service.descripcion}
                icono={service.icono}
                seleccionado={selectedService?.id === service.id}
                onClick={() => handleServiceClick(service)}
                showPricePrefix={true}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {isRelleno && (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-4" 
          id="relleno-selection-flow"
        >
          {/* 1. Refill Type */}
          <motion.div 
            variants={itemVariants}
            className="space-y-3 bg-white/45 backdrop-blur-md p-4 sm:p-5 rounded-[22px] border border-white/25 shadow-premium"
          >
            <h3 className="font-display font-bold text-sm text-brand-dark tracking-tight flex items-center gap-1.5 pl-1">
              <span className="text-[#f37b9b] font-extrabold">1.</span> Tipo de relleno *
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {CONFIG.rellenoOpciones.tipos.map((tipo) => {
                const isSelected = rellenoDetalles.tipoId === tipo.id;
                return (
                  <button
                    type="button"
                    key={tipo.id}
                    onClick={() =>
                      onSelectRellenoDetalles((prev) => ({ ...prev, tipoId: tipo.id }))
                    }
                    className={`w-full text-left p-4 rounded-xl border transition-all duration-300 relative select-none cursor-pointer outline-none active:scale-[0.985] ${
                      isSelected
                        ? 'border-[#f37b9b]/50 bg-[#f37b9b]/5 shadow-[0_4px_12px_rgba(220,151,143,0.1)]'
                        : 'border-white/20 hover:border-[#f37b9b]/20 bg-white/45'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-3">
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-brand-dark leading-tight">
                          {tipo.nombre}
                        </p>
                        <p className="font-sans text-[11px] text-brand-dark/70 mt-1 leading-normal">
                          {tipo.descripcion}
                        </p>
                      </div>
                      <span translate="no" className="notranslate font-display font-bold text-sm text-[#f37b9b] shrink-0">
                        {formatCurrency(tipo.precio)}
                      </span>
                    </div>

                    {/* Radio circle dot */}
                    <div className={`absolute top-4 right-4 w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected 
                        ? 'bg-[#f37b9b] border-[#f37b9b]' 
                        : 'border-brand-dark/15'
                    }`}>
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* 2. Repair Count Chips */}
          <motion.div 
            variants={itemVariants}
            className="space-y-3 bg-white/45 backdrop-blur-md p-4 sm:p-5 rounded-[22px] border border-white/25 shadow-premium"
          >
            <h3 className="font-display font-bold text-sm text-brand-dark tracking-tight flex items-center gap-1.5 pl-1">
              <span className="text-[#f37b9b] font-extrabold">2.</span> ¿Cuántas uñas necesitan reparación? *
            </h3>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {CONFIG.rellenoOpciones.reparacion.map((rep) => {
                const isSelected = rellenoDetalles.reparacionesId === rep.id;
                return (
                  <button
                    type="button"
                    key={rep.id}
                    onClick={() =>
                      onSelectRellenoDetalles((prev) => ({
                        ...prev,
                        reparacionesId: rep.id,
                      }))
                    }
                    className={`px-3.5 py-2 rounded-full border text-[11.5px] font-display font-semibold transition-all duration-300 cursor-pointer outline-none active:scale-95 ${
                      isSelected
                        ? 'bg-[#f37b9b] border-[#f37b9b] text-white shadow-[0_4px_12px_rgba(220,151,143,0.3)]'
                        : 'border-white/25 bg-white/45 text-brand-dark hover:border-[#f37b9b]/20'
                    }`}
                  >
                    {rep.nombre}
                    {rep.precio > 0 && (
                      <span translate="no" className="notranslate">
                        {` (+${formatCurrency(rep.precio)})`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* 3. Design Change */}
          <motion.div 
            variants={itemVariants}
            className="space-y-3 bg-white/45 backdrop-blur-md p-4 sm:p-5 rounded-[22px] border border-white/25 shadow-premium"
          >
            <h3 className="font-display font-bold text-sm text-brand-dark tracking-tight flex items-center gap-1.5 pl-1">
              <span className="text-[#f37b9b] font-extrabold">3.</span> ¿Deseas cambiar el diseño? *
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CONFIG.rellenoOpciones.cambioDiseno.map((opt) => {
                const isSelected = rellenoDetalles.cambioDisenoId === opt.id;
                return (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() =>
                      onSelectRellenoDetalles((prev) => ({
                        ...prev,
                        cambioDisenoId: opt.id,
                      }))
                    }
                    className={`text-left p-4 rounded-xl border transition-all duration-300 cursor-pointer outline-none active:scale-[0.98] ${
                      isSelected
                        ? 'border-[#f37b9b]/50 bg-[#f37b9b]/5 shadow-[0_4px_12px_rgba(220,151,143,0.1)]'
                        : 'border-white/20 hover:border-[#f37b9b]/20 bg-white/45'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <p className="font-display font-bold text-sm text-brand-dark leading-tight">
                        {opt.id === 'cambio_si' ? 'Sí, cambiar diseño' : 'No cambiar'}
                      </p>
                      <span translate="no" className="notranslate font-display font-bold text-xs text-[#f37b9b] shrink-0">
                        {opt.precio > 0 ? `+${formatCurrency(opt.precio)}` : formatCurrency(0)}
                      </span>
                    </div>
                    <p className="font-sans text-[11px] text-brand-dark/70 mt-1.5 leading-normal">
                      {opt.descripcion}
                    </p>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Button Action - Only visible or clickable when category is relleno (other categories auto-advance) */}
      {isRelleno && (
        <motion.div 
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-2"
        >
          <div className="relative group">
            <div className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-[#f37b9b] to-[#f37b9b] opacity-0 blur-lg transition-all duration-500 pointer-events-none ${
              isValid() ? 'group-hover:opacity-30' : ''
            }`} />
            <button
              type="button"
              onClick={nextStep}
              disabled={!isValid()}
              id="btn-services-continue"
              className={`w-full min-h-[56px] rounded-2xl font-display font-semibold text-base tracking-wide transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                isValid()
                  ? 'bg-gradient-to-r from-[#f37b9b] via-[#ef6b8e] to-[#e8547e] text-white shadow-premium hover:shadow-premium-lg hover:scale-[1.01] active:scale-[0.97]'
                  : 'bg-brand-pink-light/40 text-brand-dark/30 cursor-not-allowed border border-white/20'
              }`}
            >
              <span>Continuar</span>
              <ArrowRight className="w-4.5 h-4.5 stroke-[2.5]" />
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
