'use client';

import type { ReactNode } from 'react';
import { useMotionPresence, motionDataAttr } from '@/hooks/useWargameMotion';

interface WargameAnimatedBannerProps {
  visible: boolean;
  className?: string;
  children: ReactNode;
}

export default function WargameAnimatedBanner({
  visible,
  className = '',
  children,
}: WargameAnimatedBannerProps) {
  const { mounted, phase } = useMotionPresence(visible, 200);

  if (!mounted) return null;

  return (
    <div className={`wargame-banner-enter ${className}`} {...motionDataAttr(phase)}>
      {children}
    </div>
  );
}