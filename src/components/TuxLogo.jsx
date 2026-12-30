import React from 'react';

export function TuxLogo({ size = 30, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="CPLF Tux logo"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="tuxBellyGrad" x1="32" y1="30" x2="32" y2="57" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
        <linearGradient id="tuxHatGrad" x1="32" y1="5" x2="32" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="tuxFeetGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd84d" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Flippers */}
      <ellipse cx="14" cy="40" rx="5.5" ry="11.5" transform="rotate(28 14 40)" fill="#141824" stroke="#2c344a" strokeWidth="1" />
      <ellipse cx="50" cy="40" rx="5.5" ry="11.5" transform="rotate(-28 50 40)" fill="#141824" stroke="#2c344a" strokeWidth="1" />

      {/* Plump penguin body */}
      <path
        d="M32 16 C22 16 17 24 15 38 C14 47 19 56 32 56 C45 56 50 47 49 38 C47 24 42 16 32 16 Z"
        fill="#141824"
        stroke="#2c344a"
        strokeWidth="1.2"
      />

      {/* White belly */}
      <ellipse cx="32" cy="43" rx="12" ry="12.5" fill="url(#tuxBellyGrad)" />

      {/* Cute webbed yellow feet */}
      <ellipse cx="22.5" cy="54.5" rx="7" ry="4.2" transform="rotate(-14 22.5 54.5)" fill="url(#tuxFeetGrad)" />
      <ellipse cx="41.5" cy="54.5" rx="7" ry="4.2" transform="rotate(14 41.5 54.5)" fill="url(#tuxFeetGrad)" />

      {/* Expressive Tux eyes */}
      <ellipse cx="26.5" cy="26.5" rx="4.6" ry="5.5" fill="#ffffff" />
      <ellipse cx="37.5" cy="26.5" rx="4.6" ry="5.5" fill="#ffffff" />
      <circle cx="27.3" cy="27.2" r="2.7" fill="#0d111a" />
      <circle cx="36.7" cy="27.2" r="2.7" fill="#0d111a" />
      <circle cx="28.1" cy="26.1" r="1" fill="#ffffff" />
      <circle cx="37.5" cy="26.1" r="1" fill="#ffffff" />

      {/* Bright yellow beak */}
      <path
        d="M27.2 31.2 Q32 28.4 36.8 31.2 Q36 35.8 32 37.2 Q28 35.8 27.2 31.2 Z"
        fill="url(#tuxFeetGrad)"
        stroke="#d97706"
        strokeWidth="0.6"
      />

      {/* Crisp White Fedora ("White Hat") with yellow band matching beak & feet */}
      <ellipse cx="32" cy="18.2" rx="17" ry="3.7" transform="rotate(-4 32 18.2)" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.6" />
      <path
        d="M21 17.5 C21.2 10.5 23.6 6.8 27.6 7.4 C29.8 7.8 31.2 8.7 32 8.7 C32.8 8.7 34.4 7.5 36.4 7.2 C40.4 6.6 42.6 10.2 43 17.2 Z"
        fill="url(#tuxHatGrad)"
        stroke="#cbd5e1"
        strokeWidth="0.7"
      />
      {/* Golden-yellow fedora ribbon band */}
      <path
        d="M21.2 14.9 Q32 17.4 42.8 14.5 L43 17.3 Q32 20.1 21 17.6 Z"
        fill="url(#tuxFeetGrad)"
      />
    </svg>
  );
}
