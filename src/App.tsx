/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { AppState, FlowType, RellenoState } from './types';
import { CONFIG, Service } from './config/config';
import { calculatePrice } from './utils/whatsapp';

// Reusable Components
import ProgressBar from './components/ProgressBar';
import SummaryCard from './components/SummaryCard';
import Logo from './components/Logo';

// Screens
import Welcome from './screens/Welcome';
import VideoTransition from './screens/VideoTransition';
import introVideo from './screens/video.mp4';
import Step1ServiceCategory from './screens/Step1ServiceCategory';
import Step2ServiceDetails from './screens/Step2ServiceDetails';
import Step3DateTime from './screens/Step3DateTime';
import Step4CustomerInfo from './screens/Step4CustomerInfo';
import Step5ReferencePhotos from './screens/Step5ReferencePhotos';
import Step6SummaryWhatsApp from './screens/Step6SummaryWhatsApp';

import nombreLogoImg from './screens/carlita-nails-logo-transparent.png';
import { AssetProvider, useAssets } from './context/AssetContext';
import AdminPanel from './components/AdminPanel';
import PinGate from './components/PinGate';
import GalleryModal from './components/GalleryModal';
import ReviewsListModal from './components/ReviewsListModal';
import ConfirmBooking from './screens/ConfirmBooking';
import CarlitaPanel from './screens/CarlitaPanel';
import ReviewModal from './screens/ReviewModal';

const INITIAL_STATE: AppState = {
  flujoSeleccionado: null,
  servicio: null,
  retiroPrevio: null,
  rellenoDetalles: {
    tipoId: null,
    reparacionesId: null,
    cambioDisenoId: null,
  },
  fecha: null,
  hora: null,
  nombre: '',
  telefono: '',
  imagenes: [],
  precioEstimado: 0,
};

function BookingWizard() {
  const { getIntroVideo, getRetiroPrevio, getGalleryImages, getCategories } = useAssets();
  const introVideoSrc = getIntroVideo();
  const [step, setStep] = useState<number>(0); // 0 is Welcome, 1-6 are the booking wizard steps
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hasPlayedIntroVideo, setHasPlayedIntroVideo] = useState<boolean>(false);
  const [isTransitioningVideo, setIsTransitioningVideo] = useState<boolean>(false);
  const [showGallery, setShowGallery] = useState<boolean>(false);
  const [showReviews, setShowReviews] = useState<boolean>(false);

  // Recalculate price in state whenever state parameters change
  useEffect(() => {
    const computedPrice = calculatePrice(state, getRetiroPrevio().precio, getCategories());
    if (computedPrice !== state.precioEstimado) {
      setState((prev) => ({ ...prev, precioEstimado: computedPrice }));
    }
  }, [
    state.flujoSeleccionado,
    state.servicio,
    state.retiroPrevio,
    state.rellenoDetalles.tipoId,
    state.rellenoDetalles.reparacionesId,
    state.rellenoDetalles.cambioDisenoId,
  ]);

  // Navigation handlers
  const nextStep = () => {
    setStep((prev) => Math.min(prev + 1, 6));
    try {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      try {
        window.scrollTo(0, 0);
      } catch (err) {
        console.warn('Scroll failed', err);
      }
    }
  };

  const prevStep = () => {
    setStep((prev) => Math.max(prev - 1, 0));
    try {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      try {
        window.scrollTo(0, 0);
      } catch (err) {
        console.warn('Scroll failed', err);
      }
    }
  };

  const startFlow = () => {
    if (!hasPlayedIntroVideo) {
      setIsTransitioningVideo(true);
    } else {
      setStep(1);
    }
  };

  // State modification updaters
  const handleSelectCategory = (category: FlowType) => {
    setState((prev) => {
      // If changing category, reset selected service & filling details to prevent state leakage
      if (prev.flujoSeleccionado !== category) {
        return {
          ...prev,
          flujoSeleccionado: category,
          servicio: null,
          retiroPrevio: null,
          rellenoDetalles: {
            tipoId: null,
            reparacionesId: null,
            cambioDisenoId: null,
          },
        };
      }
      return prev;
    });
  };

  const handleSelectService = (service: Service) => {
    setState((prev) => ({
      ...prev,
      servicio: service,
    }));
  };

  const handleSetRetiroPrevio = (needsRetiro: boolean) => {
    setState((prev) => ({
      ...prev,
      retiroPrevio: needsRetiro,
    }));
  };

  const handleSelectGalleryImage = (image: string) => {
    setState((prev) => ({
      ...prev,
      flujoSeleccionado: 'galeria',
      servicio: null,
      retiroPrevio: null,
      rellenoDetalles: { tipoId: null, reparacionesId: null, cambioDisenoId: null },
      imagenes: [image],
    }));
    setShowGallery(false);
    setHasPlayedIntroVideo(true);
    setStep(3);
  };

  // Used only when the client jumped straight from the gallery: going back from
  // date/time should return to Welcome, since there's no category/design step to return to.
  const handlePrevFromDateTimeInGalleryFlow = () => {
    setState((prev) => ({
      ...prev,
      flujoSeleccionado: null,
      imagenes: [],
    }));
    setStep(0);
  };

  const handleSelectRellenoDetalles = (
    updater: (prev: RellenoState) => RellenoState
  ) => {
    setState((prev) => ({
      ...prev,
      rellenoDetalles: updater(prev.rellenoDetalles),
    }));
  };

  const handleSelectDate = (date: string) => {
    setState((prev) => ({
      ...prev,
      fecha: date,
    }));
  };

  const handleSelectTime = (time: string) => {
    setState((prev) => ({
      ...prev,
      hora: time,
    }));
  };

  const handleChangeNombre = (name: string) => {
    setState((prev) => ({
      ...prev,
      nombre: name,
    }));
  };

  const handleChangeTelefono = (phone: string) => {
    setState((prev) => ({
      ...prev,
      telefono: phone,
    }));
  };

  const handleChangeImages = (imagesList: string[]) => {
    setState((prev) => ({
      ...prev,
      imagenes: imagesList,
    }));
  };

  return (
    <div
      className={`min-h-screen flex flex-col justify-start items-center pb-12 pt-2 md:pt-8 transition-colors duration-300 ${
        isTransitioningVideo ? 'bg-[#f9c4b5]' : 'bg-brand-bg'
      }`}
      id="wendy-app-root"
    >
      {/* Outer App Frame (Mobile-first centered container) */}
      <div
        className={`w-full max-w-lg md:border md:border-brand-pink/15 md:rounded-[40px] md:shadow-premium-lg flex flex-col min-h-[92vh] md:min-h-[85vh] overflow-hidden relative transition-colors duration-300 ${
          isTransitioningVideo ? 'bg-[#f9c4b5]' : 'bg-brand-bg'
        }`}
      >
        
        {/* Subtle decorative gold light flare */}
        <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-brand-gold/5 blur-3xl pointer-events-none"></div>
        <div className="absolute top-1/2 -left-20 w-56 h-56 rounded-full bg-brand-pink/5 blur-3xl pointer-events-none"></div>

        {/* Preload video in background completely silently and collapsed */}
        {!hasPlayedIntroVideo && (
          <video src={introVideoSrc} preload="auto" className="hidden" muted playsInline />
        )}

        {/* Dynamic header / logo with progress */}
        {step > 0 && (
          <header className="pt-5 pb-3 px-6 flex flex-col items-center gap-3.5 border-b border-brand-pink-light/30 bg-brand-bg/75 backdrop-blur-md sticky top-0 z-50 select-none">
            {/* Elegant New Logo replacing both the icon logo and text */}
            <div className="flex flex-col items-center justify-center text-center select-none">
              <img 
                src={nombreLogoImg} 
                alt="Carlita Nails"
                className="w-auto h-20 sm:h-24 object-contain filter drop-shadow-[0_2px_6px_rgba(220,151,143,0.15)] hover:scale-[1.02] transition-transform duration-300 animate-fade-in"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Standard Progress bar */}
            <ProgressBar currentStep={step} totalSteps={6} />
          </header>
        )}

        {/* Main interactive step area */}
        <main className="flex-1 px-5 md:px-6 py-6 overflow-y-auto">
          {isTransitioningVideo ? (
            <VideoTransition
              onComplete={() => {
                setHasPlayedIntroVideo(true);
                setIsTransitioningVideo(false);
                setStep(1);
              }}
            />
          ) : (
            <>
              {step === 0 && <Welcome onStart={startFlow} onOpenGallery={() => setShowGallery(true)} onOpenReviews={() => setShowReviews(true)} />}

              {step === 1 && (
                <Step1ServiceCategory
                  selected={state.flujoSeleccionado}
                  onSelect={handleSelectCategory}
                  nextStep={nextStep}
                />
              )}

              {step === 2 && state.flujoSeleccionado && (
                <Step2ServiceDetails
                  category={state.flujoSeleccionado}
                  selectedService={state.servicio}
                  retiroPrevio={state.retiroPrevio}
                  rellenoDetalles={state.rellenoDetalles}
                  onSelectService={handleSelectService}
                  onSetRetiroPrevio={handleSetRetiroPrevio}
                  onSelectRellenoDetalles={handleSelectRellenoDetalles}
                  nextStep={nextStep}
                  prevStep={prevStep}
                />
              )}

              {step === 3 && (
                <Step3DateTime
                  selectedDate={state.fecha}
                  selectedTime={state.hora}
                  onSelectDate={handleSelectDate}
                  onSelectTime={handleSelectTime}
                  nextStep={nextStep}
                  prevStep={state.flujoSeleccionado === 'galeria' ? handlePrevFromDateTimeInGalleryFlow : prevStep}
                />
              )}

              {step === 4 && (
                <Step4CustomerInfo
                  nombre={state.nombre}
                  telefono={state.telefono}
                  onChangeNombre={handleChangeNombre}
                  onChangeTelefono={handleChangeTelefono}
                  nextStep={nextStep}
                  prevStep={prevStep}
                />
              )}

              {step === 5 && (
                <Step5ReferencePhotos
                  images={state.imagenes}
                  onChangeImages={handleChangeImages}
                  nextStep={nextStep}
                  prevStep={prevStep}
                />
              )}

              {step === 6 && (
                <Step6SummaryWhatsApp
                  state={state}
                  prevStep={prevStep}
                />
              )}
            </>
          )}
        </main>

        {/* Real-time floating SummaryCard */}
        {step >= 1 && step < 6 && (
          <div className="px-5 md:px-6 pb-6 pt-2 bg-gradient-to-t from-brand-bg/95 to-transparent sticky bottom-0 select-none z-40">
            <SummaryCard state={state} />
          </div>
        )}
      </div>

      <AnimatePresence>
        {showGallery && (
          <GalleryModal
            images={getGalleryImages()}
            onClose={() => setShowGallery(false)}
            onSelectImage={handleSelectGalleryImage}
          />
        )}
        {showReviews && (
          <ReviewsListModal onClose={() => setShowReviews(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function AppContent() {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));

  useEffect(() => {
    const handleHashChange = () => {
      setHash(window.location.hash);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (hash === '#admin') {
    return (
      <PinGate>
        <AdminPanel renderPreview={() => <BookingWizard />} />
      </PinGate>
    );
  }

  if (hash.startsWith('#confirmar')) {
    return <ConfirmBooking />;
  }

  if (hash.startsWith('#panel')) {
    return (
      <PinGate>
        <CarlitaPanel />
      </PinGate>
    );
  }

  if (hash.startsWith('#resenas')) {
    return <ReviewModal />;
  }

  return <BookingWizard />;
}

export default function App() {
  return (
    <AssetProvider>
      <AppContent />
    </AssetProvider>
  );
}
