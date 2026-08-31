/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Star, CheckCircle2, Loader2, X, ImagePlus } from 'lucide-react';
import { submitReview } from '../utils/cloudflare';
import { CONFIG } from '../config/config';
import Logo from '../components/Logo';

const MAX_MESSAGE_LENGTH = 500;

// Resizes/compresses an uploaded photo before sending it as base64, since reviews
// are submitted publicly (no upload key) and stored directly inside the review JSON.
function compressImage(base64Str: string, maxDimension = 1000): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
  });
}

interface ReviewModalProps {
  onClose?: () => void;
}

export default function ReviewModal({ onClose }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [nombre, setNombre] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [imagen, setImagen] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [touched, setTouched] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValid = rating > 0 && nombre.trim().length >= 2;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const compressed = await compressImage(reader.result as string);
      setImagen(compressed);
      setIsCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    setTouched(true);
    if (!isValid || status === 'sending') return;
    setStatus('sending');
    const id = await submitReview({
      nombre: nombre.trim(),
      estrellas: rating,
      mensaje: mensaje.trim(),
      imagen: imagen || undefined,
    });
    setStatus(id ? 'sent' : 'idle');
    if (!id) {
      alert('No se pudo enviar tu reseña. Intenta de nuevo.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-brand-bg" id="review-modal-root">
      <div className="w-full max-w-sm bg-white/50 backdrop-blur-md border border-white/40 rounded-[28px] shadow-premium-lg p-6 sm:p-7 space-y-5 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-brand-dark/50 hover:bg-white/60 cursor-pointer transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="flex flex-col items-center gap-2 text-center">
          <Logo size="sm" />
          <h1 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">
            {status === 'sent' ? '¡Gracias por tu opinión!' : `Cuéntanos tu experiencia`}
          </h1>
        </div>

        {status === 'sent' ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-2 py-6 text-center"
          >
            <CheckCircle2 className="w-9 h-9 text-emerald-500" />
            <p className="text-sm font-display font-bold text-brand-dark">Tu reseña fue enviada</p>
            <p className="text-[11px] text-brand-dark/60 font-sans">Gracias por ayudar a {CONFIG.nombreNegocio} a crecer.</p>
          </motion.div>
        ) : (
          <>
            <div className="flex flex-col items-center gap-2">
              <p className="text-xs font-sans text-brand-dark/70">¿Cuántas estrellas le das al servicio?</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 cursor-pointer active:scale-90 transition-transform"
                    aria-label={`${star} estrellas`}
                  >
                    <Star
                      className={`w-8 h-8 transition-colors ${
                        star <= (hoverRating || rating) ? 'fill-[#f37b9b] text-[#f37b9b]' : 'text-brand-dark/20'
                      }`}
                    />
                  </button>
                ))}
              </div>
              {touched && rating === 0 && (
                <p className="text-[11px] font-sans text-rose-500">Por favor elige una calificación.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-nombre" className="block text-xs font-display font-bold text-brand-dark/75 uppercase tracking-wider pl-1.5">
                Tu nombre <span className="text-[#f37b9b] font-black">*</span>
              </label>
              <input
                type="text"
                id="review-nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Escribe tu nombre"
                className="w-full min-h-[48px] px-4 bg-white/60 backdrop-blur-sm border border-white/30 rounded-[16px] font-sans text-sm text-brand-dark placeholder-brand-dark/50 outline-none focus:border-[#f37b9b] focus:bg-white/90 transition-all"
              />
              {touched && nombre.trim().length < 2 && (
                <p className="text-[11px] font-sans text-rose-500 pl-1.5">Escribe tu nombre para continuar.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center pl-1.5 pr-1.5">
                <label htmlFor="review-mensaje" className="block text-xs font-display font-bold text-brand-dark/75 uppercase tracking-wider">
                  Cuéntanos más (opcional)
                </label>
                <span className="text-[10px] font-sans text-brand-dark/40">{mensaje.length}/{MAX_MESSAGE_LENGTH}</span>
              </div>
              <textarea
                id="review-mensaje"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
                placeholder="Ej. Me encantó cómo quedaron mis uñas..."
                rows={4}
                className="w-full px-4 py-3 bg-white/60 backdrop-blur-sm border border-white/30 rounded-[16px] font-sans text-sm text-brand-dark placeholder-brand-dark/50 outline-none focus:border-[#f37b9b] focus:bg-white/90 transition-all resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-display font-bold text-brand-dark/75 uppercase tracking-wider pl-1.5">
                Foto de tus uñas (opcional)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {imagen ? (
                <div className="relative w-full h-36 rounded-[16px] overflow-hidden border border-white/30">
                  <img src={imagen} alt="Foto de reseña" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImagen(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 text-white cursor-pointer hover:bg-black/70 transition-colors"
                    aria-label="Quitar foto"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isCompressing}
                  className="w-full h-24 rounded-[16px] border-2 border-dashed border-brand-dark/20 bg-white/40 flex flex-col items-center justify-center gap-1.5 text-brand-dark/50 cursor-pointer hover:bg-white/60 hover:border-[#f37b9b]/40 transition-all disabled:opacity-60"
                >
                  {isCompressing ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
                  <span className="text-[11px] font-sans">{isCompressing ? 'Procesando...' : 'Toca para agregar una foto'}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={status === 'sending'}
              className="w-full min-h-[52px] rounded-2xl bg-[#f37b9b] hover:bg-[#ef6b8e] text-white font-display font-bold text-sm tracking-wide shadow-[0_10px_24px_-5px_rgba(243,123,155,0.5)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.97] disabled:opacity-60"
            >
              {status === 'sending' ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Star className="w-4.5 h-4.5" />}
              {status === 'sending' ? 'Enviando...' : 'Enviar reseña'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
