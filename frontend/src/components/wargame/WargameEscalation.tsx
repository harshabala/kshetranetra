'use client';

import { useEffect, useRef } from 'react';
import { EscalationLadder } from '@/components/EscalationLadder';

interface WargameEscalationProps {
  currentLevel: number;
}

export default function WargameEscalation({ currentLevel }: WargameEscalationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prevLevel = useRef(currentLevel);

  useEffect(() => {
    if (prevLevel.current !== currentLevel && containerRef.current) {
      containerRef.current.classList.add('ring-1', 'ring-hostile/30');
      const timer = window.setTimeout(() => {
        containerRef.current?.classList.remove('ring-1', 'ring-hostile/30');
      }, 1200);
      prevLevel.current = currentLevel;
      return () => window.clearTimeout(timer);
    }
  }, [currentLevel]);

  return (
    <div ref={containerRef} className="h-full min-h-[320px] transition-shadow duration-500">
      <EscalationLadder levels={[]} currentLevel={currentLevel} />
    </div>
  );
}