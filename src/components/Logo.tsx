/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAssets } from '../context/AssetContext';
import defaultLogo from '../screens/logocarlita.png';
import nombreLogoImg from '../screens/nombre1.png';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function Logo({ className = '', size = 'md' }: LogoProps) {
  const { getLogo } = useAssets();
  const [hasError, setHasError] = useState(false);
  const rawLogo = getLogo();

  // Safely extract string URL or base64 from rawLogo
  let logoSrc = defaultLogo;
  if (!hasError && rawLogo) {
    if (typeof rawLogo === 'string' && rawLogo.trim()) {
      logoSrc = rawLogo;
    } else if (typeof rawLogo === 'object' && rawLogo !== null) {
      const val = (rawLogo as any).value || (rawLogo as any).url || (rawLogo as any).src;
      if (typeof val === 'string' && val.trim()) {
        logoSrc = val;
      }
    }
  }

  const dimensions = {
    sm: 'w-24 h-24',
    md: 'w-44 h-44 md:w-48 md:h-48',
    lg: 'w-64 h-64 md:w-72 md:h-72',
  }[size];

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${dimensions} ${className}`} id="wendy-logo-container">
      {/* Custom Image Logo */}
      <img
        src={logoSrc}
        alt="Carlita Nails"
        className="w-full h-full object-contain relative z-10 animate-fade-in"
        onError={() => {
          if (!hasError) {
            setHasError(true);
          }
        }}
        referrerPolicy="no-referrer"
      />
    </div>
  );
}


