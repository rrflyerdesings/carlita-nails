/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { AssetInfo } from '../context/AssetContext';

interface AssetRendererProps {
  asset: AssetInfo | any;
  className?: string;
}

export default function AssetRenderer({ asset, className = 'w-5 h-5' }: AssetRendererProps) {
  const [hasError, setHasError] = useState(false);

  // Reset error state if the asset source changes
  useEffect(() => {
    setHasError(false);
  }, [asset]);

  if (!asset) {
    const FallbackIcon = Icons.Sparkles;
    return <FallbackIcon className={className} />;
  }

  // Helper to extract image source if present
  let imgSrc = '';
  let scale = 1;
  let posX = 0;
  let posY = 0;

  if (typeof asset === 'string') {
    const trimmed = asset.trim();
    if (
      trimmed.startsWith('data:') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('/') ||
      trimmed.startsWith('blob:') ||
      /\.(png|jpe?g|webp|svg|gif|avif)($|\?)/i.test(trimmed)
    ) {
      imgSrc = trimmed;
    }
  } else if (typeof asset === 'object' && asset !== null) {
    scale = asset.scale ?? 1;
    posX = asset.positionX ?? 0;
    posY = asset.positionY ?? 0;

    const rawVal = asset.value || asset.url || asset.src;
    if (typeof rawVal === 'string') {
      const trimmedVal = rawVal.trim();
      if (
        asset.type === 'image' ||
        asset.type === 'custom-image' ||
        trimmedVal.startsWith('data:') ||
        trimmedVal.startsWith('http://') ||
        trimmedVal.startsWith('https://') ||
        trimmedVal.startsWith('/') ||
        trimmedVal.startsWith('blob:') ||
        /\.(png|jpe?g|webp|svg|gif|avif)($|\?)/i.test(trimmedVal)
      ) {
        imgSrc = trimmedVal;
      }
    }
  }

  // If valid image source found and hasn't failed to load
  if (imgSrc && !hasError) {
    return (
      <img
        src={imgSrc}
        alt="Icon"
        className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-transform duration-300"
        style={{
          transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
          transformOrigin: 'center center',
        }}
        onError={() => setHasError(true)}
        referrerPolicy="no-referrer"
      />
    );
  }

  // If string is an emoji or single non-alphabet symbol
  const rawStr = typeof asset === 'string' ? asset : (asset.value || '');
  if (typeof rawStr === 'string' && /\p{Extended_Pictographic}/u.test(rawStr)) {
    return (
      <span className="flex items-center justify-center text-lg select-none pointer-events-none leading-none">
        {rawStr}
      </span>
    );
  }

  // Lucide icon lookup
  const iconName = typeof asset === 'string' ? asset : (asset.value || 'Sparkles');
  const IconComponent = (Icons as any)[iconName] || Icons.Sparkles;

  return <IconComponent className={className} />;
}


