import React, { useId } from 'react';

interface SpaceLogoProps {
  size?: number;
  className?: string;
}

export const SpaceLogo: React.FC<SpaceLogoProps> = ({ size = 28, className = '' }) => {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke={`url(#${gradId})`} strokeWidth="2.4" strokeLinecap="round">
        <ellipse cx="20" cy="20" rx="14.5" ry="5.6" />
        <ellipse cx="20" cy="20" rx="14.5" ry="5.6" transform="rotate(60 20 20)" />
        <ellipse cx="20" cy="20" rx="14.5" ry="5.6" transform="rotate(-60 20 20)" />
      </g>
      <circle cx="20" cy="20" r="2.8" fill={`url(#${gradId})`} />
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#bef264" />
          <stop offset="1" stopColor="#84cc16" />
        </linearGradient>
      </defs>
    </svg>
  );
};
