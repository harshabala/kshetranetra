'use client';

import type { ReactNode } from 'react';
import { useMotionPresence, motionDataAttr } from '@/hooks/useWargameMotion';

interface WargameMotionOverlayProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  backdropClassName?: string;
  zIndexClass?: string;
  panelClassName?: string;
  instant?: boolean;
  role?: string;
  'aria-label'?: string;
}

export default function WargameMotionOverlay({
  open,
  children,
  className = 'bg-canvas/75 backdrop-blur-sm',
  backdropClassName,
  zIndexClass = 'z-50',
  panelClassName = 'max-w-lg',
  instant = false,
  role,
  'aria-label': ariaLabel,
}: WargameMotionOverlayProps) {
  const { mounted, phase } = useMotionPresence(open);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center ${zIndexClass}`}
      role={role}
      aria-label={ariaLabel}
    >
      <div
        className={`wargame-overlay-backdrop absolute inset-0 ${className} ${backdropClassName ?? ''}`}
        {...motionDataAttr(phase, instant)}
        aria-hidden
      />
      <div
        className={`wargame-overlay-panel relative z-10 mx-4 w-full ${panelClassName}`}
        {...motionDataAttr(phase, instant)}
      >
        {children}
      </div>
    </div>
  );
}