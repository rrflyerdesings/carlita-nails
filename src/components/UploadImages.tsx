/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { CONFIG } from '../config/config';

interface UploadImagesProps {
  images: string[]; // List of Object URLs
  onChange: (images: string[]) => void;
}

export default function UploadImages({ images, onChange }: UploadImagesProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setWarning(null);

    const newImages = [...images];
    let exceeded = false;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (!file.type.startsWith('image/')) {
        setWarning('Por favor, selecciona únicamente archivos de imagen.');
        continue;
      }

      if (newImages.length >= 5) {
        exceeded = true;
        break;
      }

      const previewUrl = URL.createObjectURL(file);
      newImages.push(previewUrl);
    }

    if (exceeded) {
      setWarning('Solo puedes agregar hasta 5 imágenes de referencia.');
    }

    onChange(newImages);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const triggerSelect = () => {
    fileInputRef.current?.click();
  };

  const removeImage = (indexToRemove: number) => {
    setWarning(null);
    const updated = images.filter((_, idx) => idx !== indexToRemove);
    try {
      URL.revokeObjectURL(images[indexToRemove]);
    } catch (e) {
      console.warn(e);
    }
    onChange(updated);
  };

  return (
    <div className="w-full space-y-4" id="upload-images-component">
      {/* Upload Zone */}
      {images.length < 5 && (
        <motion.div
          whileHover={{ scale: 1.005 }}
          whileTap={{ scale: 0.99 }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerSelect}
          className={`flex flex-col items-center justify-center border-2 border-dashed rounded-[22px] p-6 sm:p-8 transition-all duration-300 cursor-pointer text-center select-none ${
            isDragOver
              ? 'border-[#f37b9b] bg-[#f37b9b]/5 scale-[1.01]'
              : 'border-white/30 bg-white/45 hover:border-[#f37b9b]/40 hover:bg-white/80'
          }`}
          style={{
            boxShadow: '0 12px 30px -15px rgba(62,42,42,0.06), inset 0 0 0 1px rgba(255,255,255,0.4)'
          }}
        >
          <input
            type="file"
            multiple
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#f37b9b]/10 text-[#f37b9b] mb-3.5 shadow-sm">
            <Upload className="w-5 h-5 stroke-[2.2]" />
          </div>
          <p className="font-display font-bold text-sm sm:text-base text-brand-dark leading-tight">
            {isDragOver ? '¡Suelta tus fotos aquí!' : 'Sube fotos de referencia'}
          </p>
          <p className="text-[11px] sm:text-xs text-brand-dark/65 mt-1.5 font-sans leading-relaxed max-w-xs mx-auto">
            Arrastra y suelta tus archivos aquí, o <span className="text-[#f37b9b] font-bold underline">búscalas</span>
            <br />
            Puedes agregar hasta 5 fotos ({images.length}/5)
          </p>
        </motion.div>
      )}

      {/* Warning Alert banner */}
      <AnimatePresence>
        {warning && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="flex items-start gap-2.5 p-4 bg-amber-500/10 border border-amber-500/20 rounded-[18px] text-amber-800 text-xs font-semibold leading-relaxed"
          >
            <AlertTriangle className="w-4.5 h-4.5 shrink-0 stroke-[2.2] text-amber-600" />
            <span>{warning}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thumbnails list */}
      <AnimatePresence>
        {images.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="space-y-2"
          >
            <p className="text-[10px] font-display font-bold text-brand-dark/45 uppercase tracking-wider pl-1">
              Imágenes agregadas ({images.length} de 5)
            </p>
            <div className="grid grid-cols-5 gap-2.5">
              <AnimatePresence mode="popLayout">
                {images.map((imgUrl, idx) => (
                  <motion.div
                    layout
                    key={imgUrl}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                    className="relative aspect-square rounded-[18px] overflow-hidden border border-white/20 bg-white/45 shadow-sm group"
                  >
                    <img
                      src={imgUrl}
                      alt={`Referencia ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage(idx);
                      }}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center text-white hover:bg-black/80 transition-all active:scale-[0.85] shadow-sm cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info message panel */}
      <div 
        className="flex gap-3 p-4 bg-white/45 backdrop-blur-md border border-white/25 rounded-[22px]"
        style={{
          boxShadow: '0 12px 30px -15px rgba(62,42,42,0.06), inset 0 0 0 1px rgba(255,255,255,0.4)'
        }}
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#f37b9b]/10 shrink-0 text-[#f37b9b] shadow-xs">
          <ImageIcon className="w-4 h-4 stroke-[2.2]" />
        </div>
        <p className="text-[11.5px] text-brand-dark/75 leading-relaxed font-sans">
          {CONFIG.mensajes.avisoImgenes}
        </p>
      </div>
    </div>
  );
}
