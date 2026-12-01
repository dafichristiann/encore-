import React from 'react';
import type { ProductVisual } from '../types/api';

interface Props {
  visual: ProductVisual;
  name: string;
  image?: string;
  className?: string;
}

export const ProductCupVisual: React.FC<Props> = ({ visual, name, image, className = 'w-28 h-32' }) => {
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        loading="lazy"
        className={`${className} object-contain mix-blend-multiply select-none`}
      />
    );
  }
  const gradId = `cup-grad-${name.replace(/[^a-zA-Z0-9]/g, '')}-${visual.cupType}`;

  if (visual.cupType === 'food') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={visual.topColor} />
            <stop offset="60%" stopColor={visual.midColor} />
            <stop offset="100%" stopColor={visual.bottomColor} />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="96" rx="42" ry="8" fill="#00000012" />
        <rect x="24" y="42" width="72" height="48" rx="18" fill={`url(#${gradId})`} />
        <path
          d="M28 54 Q60 36 92 54"
          fill="none"
          stroke="#FFF3E0"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.7"
        />
        <circle cx="60" cy="68" r="9" fill="#D42C36" />
        <path
          d="M60 73 C55 69 54 64 57 63 C59 62 60 64 60 64 C60 64 61 62 63 63 C66 64 65 69 60 73Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (visual.cupType === 'merch') {
    return (
      <svg viewBox="0 0 120 140" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={visual.topColor} />
            <stop offset="100%" stopColor={visual.midColor} />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="126" rx="30" ry="6" fill="#00000014" />
        <rect x="38" y="18" width="44" height="12" rx="4" fill="#2A2A2E" />
        <rect x="34" y="28" width="52" height="94" rx="10" fill={`url(#${gradId})`} />
        <rect x="34" y="96" width="52" height="10" fill={visual.bottomColor} opacity="0.85" />
        {/* Signature Heart */}
        <path
          d="M60 76 C50 68 47 59 52 55 C56 52 60 56 60 58 C60 56 64 52 68 55 C73 59 70 68 60 76Z"
          fill={visual.topColor === '#D42C36' ? '#FFFFFF' : '#D42C36'}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 140" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={visual.topColor} />
          <stop offset="52%" stopColor={visual.midColor} />
          <stop offset="100%" stopColor={visual.bottomColor} />
        </linearGradient>
        <clipPath id={`clip-${gradId}`}>
          <path d="M29 36 L91 36 L82 122 C81.5 126 78 128 74 128 L46 128 C42 128 38.5 126 38 122 Z" />
        </clipPath>
      </defs>

      {/* Soft drop shadow */}
      <ellipse cx="60" cy="130" rx="28" ry="5" fill="#00000014" />

      {/* Straw */}
      <path d="M68 8 L63 40" stroke="#222226" strokeWidth="4" strokeLinecap="round" />

      {/* Frappe Whipped Dome or Flat Lid */}
      {visual.cupType === 'frappe' ? (
        <path
          d="M31 36 C33 18 46 14 60 14 C74 14 87 18 89 36 Z"
          fill="#FFF8F0"
          stroke="#E8DFD5"
          strokeWidth="1.5"
        />
      ) : (
        <path
          d="M27 33 C27 29 31 27 35 27 L85 27 C89 27 93 29 93 33 L93 37 L27 37 Z"
          fill="#FFFFFF"
          stroke="#D8DCE2"
          strokeWidth="1.5"
        />
      )}

      {/* Cup Liquid Body */}
      <g clipPath={`url(#clip-${gradId})`}>
        <rect x="25" y="34" width="70" height="98" fill={`url(#${gradId})`} />

        {/* Ice Cubes for Iced Cups */}
        {visual.cupType !== 'hot-cup' && (
          <g opacity="0.32" fill="#FFFFFF">
            <rect x="37" y="41" width="14" height="14" rx="3" transform="rotate(12 44 48)" />
            <rect x="55" y="39" width="15" height="15" rx="3" transform="rotate(-8 62 46)" />
            <rect x="71" y="43" width="13" height="13" rx="3" transform="rotate(18 77 49)" />
            <rect x="44" y="57" width="13" height="13" rx="3" transform="rotate(-14 50 63)" />
            <rect x="63" y="55" width="14" height="14" rx="3" transform="rotate(9 70 62)" />
          </g>
        )}

        {/* Glossy Cup Highlight */}
        <path d="M35 38 L42 124" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.22" />
      </g>

      {/* Cup Outline */}
      <path
        d="M29 36 L91 36 L82 122 C81.5 126 78 128 74 128 L46 128 C42 128 38.5 126 38 122 Z"
        fill="none"
        stroke="#E2E5EA"
        strokeWidth="1.5"
      />

      {/* Signature Encore Coffee Terracotta Emblem on Cup */}
      <rect x="49" y="75" width="22" height="22" rx="5" fill="#B85D43" stroke="#FAF5EE" strokeWidth="1" />
      <ellipse cx="60" cy="86" rx="5" ry="7" transform="rotate(-14 60 86)" fill="#FAF5EE" />
    </svg>
  );
};
