/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock } from 'lucide-react';
import { CONFIG } from '../config/config';
import { useAssets } from '../context/AssetContext';

interface PinGateProps {
  children: React.ReactNode;
}

/**
 * Simple PIN gate for /#admin and /#panel. The PIN lives in the same remote config as
 * everything else (so the owner can change it from her own panel, no redeploy needed),
 * with the .env value as the fallback for a brand-new deploy that hasn't set one yet.
 *
 * Intentionally asks every time (no "remember this device") — the owner asked for that
 * explicitly, since the whole point is that anyone finding the link shouldn't get in.
 *
 * This is NOT bank-grade security — the current PIN still ends up inside the public JS/
 * network traffic, so a determined person with devtools could extract it. What it DOES
 * stop is the much more common case: someone stumbling onto the URL (or guessing "/#panel")
 * and poking around or breaking things by accident.
 */
export default function PinGate({ children }: PinGateProps) {
  const { getPanelPin } = useAssets();
  const correctPin = getPanelPin();

  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  // If no PIN is configured anywhere (not even in .env), don't lock anyone out —
  // just warn in the console for whoever is setting this up.
  if (!correctPin) {
    console.warn('No hay PIN configurado (VITE_PANEL_PIN) — el panel está abierto sin PIN.');
    return <>{children}</>;
  }

  if (authed) {
    return <>{children}</>;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === correctPin) {
      setAuthed(true);
      setError(false);
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-brand-bg" id="pin-gate-root">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xs bg-white/60 backdrop-blur-md border border-white/40 rounded-[28px] shadow-premium-lg p-6 space-y-4 text-center"
      >
        <div className="mx-auto w-12 h-12 rounded-full bg-[#f37b9b]/15 text-[#f37b9b] flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-display font-extrabold text-lg text-brand-dark tracking-tight">Acceso privado</h1>
          <p className="text-xs text-brand-dark/60 font-sans mt-1">
            Ingresa el PIN de {CONFIG.nombreNegocio} para continuar.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError(false); }}
            placeholder="PIN"
            className={`w-full min-h-[50px] text-center tracking-[0.3em] font-display font-bold text-lg bg-white/70 border rounded-2xl outline-none transition-all ${
              error ? 'border-rose-400 focus:border-rose-500' : 'border-white/40 focus:border-[#f37b9b]'
            }`}
          />
          {error && <p className="text-[11px] text-rose-500 font-sans">PIN incorrecto. Intenta de nuevo.</p>}
          <button
            type="submit"
            disabled={!pin}
            className="w-full min-h-[48px] rounded-2xl bg-[#f37b9b] hover:opacity-90 text-white font-display font-bold text-sm cursor-pointer transition-opacity disabled:opacity-50"
          >
            Entrar
          </button>
        </form>
      </motion.div>
    </div>
  );
}
