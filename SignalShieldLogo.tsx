import { useId } from 'react';
import { cn } from '../lib/utils';

interface SignalShieldLogoProps {
  size?: number;
  className?: string;
}

export function SignalShieldLogo({ size = 32, className }: SignalShieldLogoProps) {
  const gradId = useId();
  const pulseId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="2"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient
          id={pulseId}
          x1="8"
          y1="20"
          x2="24"
          y2="11"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      {/* Outer faceted fintech shield crest */}
      <path
        d="M16 2.5L26.5 6.4V15.1C26.5 21.65 21.95 27.35 16 29.5C10.05 27.35 5.5 21.65 5.5 15.1V6.4L16 2.5Z"
        fill={`url(#${gradId})`}
        stroke="#10B981"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Inner precision facet */}
      <path
        d="M16 5.4L23.75 8.3V15C23.75 19.95 20.4 24.3 16 26.15C11.6 24.3 8.25 19.95 8.25 15V8.3L16 5.4Z"
        className="stroke-emerald-500/30"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* Verified ascending financial signal waveform */}
      <path
        d="M9.75 17.75L13 14.5L15.4 16.9L21.75 11.25"
        stroke={`url(#${pulseId})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Signal origin & verified peak nodes */}
      <circle cx="9.75" cy="17.75" r="1.4" fill="#34D399" />
      <circle cx="21.75" cy="11.25" r="1.6" fill="#10B981" />
    </svg>
  );
}
