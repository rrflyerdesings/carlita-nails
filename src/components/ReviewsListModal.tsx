/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Star, X, Loader2, MessageSquareOff } from 'lucide-react';
import { getPublicReviews, Review } from '../utils/cloudflare';

interface ReviewsListModalProps {
  onClose: () => void;
}

function StarRow({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`w-3.5 h-3.5 ${n <= count ? 'fill-[#f37b9b] text-[#f37b9b]' : 'text-brand-dark/15'}`} />
      ))}
    </div>
  );
}

export default function ReviewsListModal({ onClose }: ReviewsListModalProps) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  useEffect(() => {
    getPublicReviews().then(setReviews);
  }, []);

  const average = reviews && reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.estrellas, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-5"
      onClick={onClose}
      id="reviews-list-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm max-h-[80vh] bg-white/85 backdrop-blur-md border border-white/40 rounded-[28px] shadow-premium-lg flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3 shrink-0">
          <div>
            <h2 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">Reseñas</h2>
            {average && (
              <p className="flex items-center gap-1.5 text-xs text-brand-dark/60 font-sans mt-0.5">
                <Star className="w-3.5 h-3.5 fill-[#f37b9b] text-[#f37b9b]" />
                {average} de 5 · {reviews!.length} {reviews!.length === 1 ? 'reseña' : 'reseñas'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-brand-dark/50 hover:bg-white/60 cursor-pointer transition-colors shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-2.5">
          {reviews === null && (
            <div className="flex flex-col items-center gap-2 py-10 text-brand-dark/50">
              <Loader2 className="w-6 h-6 animate-spin" />
              <p className="text-xs font-sans">Cargando reseñas...</p>
            </div>
          )}

          {reviews !== null && reviews.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-10 text-brand-dark/50 text-center">
              <MessageSquareOff className="w-7 h-7" />
              <p className="text-xs font-sans">Todavía no hay reseñas.</p>
            </div>
          )}

          {reviews?.map((r) => (
            <div key={r.id} className="bg-white/60 rounded-2xl p-3.5 border border-white/40 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-brand-dark">{r.nombre}</span>
                <StarRow count={r.estrellas} />
              </div>
              {r.mensaje && <p className="text-xs text-brand-dark/75 font-sans leading-relaxed">{r.mensaje}</p>}
              {r.imagen && (
                <button
                  type="button"
                  onClick={() => setZoomedImage(r.imagen!)}
                  className="block w-full h-32 rounded-xl overflow-hidden cursor-zoom-in border border-white/30"
                >
                  <img src={r.imagen} alt={`Foto de la reseña de ${r.nombre}`} className="w-full h-full object-cover" />
                </button>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {zoomedImage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-5"
          onClick={(e) => { e.stopPropagation(); setZoomedImage(null); }}
        >
          <img src={zoomedImage} alt="Foto de reseña ampliada" className="max-w-full max-h-full rounded-2xl object-contain" />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomedImage(null); }}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 text-white cursor-pointer hover:bg-white/25 transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
