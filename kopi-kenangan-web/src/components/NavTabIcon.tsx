import React from 'react';

interface NavTabIconProps {
  tab: 'beranda' | 'menu' | 'merch' | 'saya';
  active: boolean;
  className?: string;
}

/** Adaptive navigation SVG icons that track dynamic accent and muted CSS variables. */
export const NavTabIcon: React.FC<NavTabIconProps> = ({ tab, active, className = 'w-4 h-4' }) => {
  const stroke = active ? 'var(--kk-red)' : 'var(--kk-muted)';
  const fillSoft = active ? 'var(--kk-red-soft)' : 'none';
  const fillInner = active ? 'var(--kk-card-bg)' : 'none';

  if (tab === 'beranda') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M1.28564 14.5203L10.7015 3.59789C11.3854 2.80461 12.6145 2.80461 13.2983 3.59789L22.7142 14.5203"
          stroke={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path
          d="M4.58234 10.705L10.6991 3.57871C11.3832 2.78171 12.6167 2.78171 13.3007 3.57871L19.4175 10.705L19.7669 13.1975C20.0818 15.4435 20.0664 17.7235 19.7211 19.9651C19.5464 21.0995 18.5703 21.9367 17.4228 21.9367H6.57715C5.42947 21.9367 4.45341 21.0995 4.27874 19.9651C3.93355 17.7235 3.91813 15.4435 4.23297 13.1975L4.58234 10.705Z"
          fill={fillSoft}
          stroke={stroke}
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path
          d="M11.9999 13.8667C13.5787 13.8667 14.8586 15.1466 14.8586 16.7255V21.9368H9.14111V16.7255C9.14111 15.1466 10.421 13.8667 11.9999 13.8667Z"
          fill={fillInner}
          stroke={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (tab === 'menu') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M18.777 22.3025C19.5971 22.2204 20.2334 21.5537 20.2842 20.731C20.4589 17.9026 20.5518 15.1457 20.5518 12C20.5518 8.85435 20.4589 6.09756 20.2842 3.26916C20.2334 2.44649 19.5971 1.77965 18.777 1.69756C14.0645 1.22581 9.93523 1.22581 5.22273 1.69756C4.40258 1.77965 3.76627 2.44649 3.71548 3.26916C3.54085 6.09756 3.448 8.85435 3.448 12C3.448 15.1457 3.54085 17.9026 3.71548 20.731C3.76627 21.5537 4.40258 22.2204 5.22273 22.3025C9.93521 22.7743 14.0645 22.7743 18.777 22.3025Z"
          fill={fillSoft}
          stroke={stroke}
          strokeWidth="2"
        />
        <path
          d="M8.5 8.5H15.5M8.5 12.2H15.5M8.5 15.9H13"
          stroke={stroke}
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (tab === 'merch') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M5 2H15V4H5V2Z" stroke={stroke} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <path
          d="M16 8C19.5 8 20 9 20 16"
          stroke={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path
          d="M4 8V4H16V8H4Z"
          fill={fillInner}
          stroke={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path
          d="M6.5 22L4 11V8H16V11L13.5 22H6.5Z"
          fill={fillSoft}
          stroke={stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.2" fill={fillSoft} stroke={stroke} strokeWidth="2" />
      <circle cx="12" cy="9.2" r="3.5" fill={fillInner} stroke={stroke} strokeWidth="2" />
      <path
        d="M6.2 19.6C7.5 16.9 9.6 15.5 12 15.5C14.4 15.5 16.5 16.9 17.8 19.6"
        stroke={stroke}
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
};
