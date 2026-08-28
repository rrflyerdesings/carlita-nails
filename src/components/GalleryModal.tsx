/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ImageOff, Check, ZoomIn } from 'lucide-react';

interface GalleryModalProps {
  images: string[];
  onClose: () => void;
  onSelectImage: (image: string) => void;
}

export default function GalleryModal({ images, onClose, onSelectImage }: GalleryModalProps) {
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      id="gallery-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="relative w-full max-w-lg bg-brand-bg rounded-[28px] shadow-premium-lg overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-pink-light/30 shrink-0">
          <div>
            <h2 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">Galería</h2>
            <p className="text-[12px] text-brand-dark/85 mt-0.5 font-medium">Diseños que ya hemos hecho. Toca una foto para verla mejor.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white transition-all cursor-pointer shrink-0 shadow-[0_4px_10px_-2px_rgba(243,123,155,0.5)]"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {images.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-brand-dark/50">
              <ImageOff className="w-8 h-8" />
              <p className="text-xs font-sans">Todavía no hay fotos en la galería.</p>
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-2 sm:grid-cols-3 gap-3"
              initial="hidden"
              animate="show"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.05 } },
              }}
            >
              {images.map((img, index) => (
                <motion.button
                  key={index}
                  type="button"
                  onClick={() => setZoomedImage(img)}
                  variants={{
                    hidden: { opacity: 0, y: 12, scale: 0.94 },
                    show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 260, damping: 20 } },
                  }}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  className="group relative aspect-square rounded-[20px] overflow-hidden border border-white/40 shadow-[0_6px_18px_-6px_rgba(212,140,140,0.35)] hover:shadow-[0_10px_24px_-6px_rgba(212,140,140,0.5)] cursor-pointer transition-shadow duration-300"
                >
                  <img src={img} alt={`Diseño ${index + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />

                  {/* Bottom gradient for depth + zoom hint */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-300 pointer-events-none" />
                  <div className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center text-brand-dark shadow-sm opacity-90 group-hover:scale-110 transition-transform duration-300">
                    <ZoomIn className="w-3 h-3" strokeWidth={2.5} />
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Zoomed lightbox */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[210] bg-black/92 flex flex-col items-center justify-center p-5"
            onClick={() => setZoomedImage(null)}
          >
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute top-5 right-5 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <motion.img
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              src={zoomedImage}
              alt="Diseño ampliado"
              className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />

            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectImage(zoomedImage);
              }}
              className="mt-5 w-full max-w-xs min-h-[54px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white font-display font-bold text-sm tracking-wide shadow-[0_10px_24px_-5px_rgba(243,123,155,0.5)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.97]"
            >
              <Check className="w-4.5 h-4.5 stroke-[2.5]" />
              Quiero exactamente esta
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
