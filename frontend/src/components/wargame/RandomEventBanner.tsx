'use client';

import { useEffect, useState } from 'react';
import { Eyebrow } from '@/components/ui';

interface RandomEventBannerProps {
  event: string;
}

export default function RandomEventBanner({ event }: RandomEventBannerProps) {
  const [headline, ...rest] = event.split(':');
  const detail = rest.join(':').trim();
  const [motion, setMotion] = useState<'enter' | 'visible'>('enter');

  useEffect(() => {
    setMotion('enter');
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setMotion('visible'));
    });
    return () => cancelAnimationFrame(frame);
  }, [event]);

  return (
    <section
      className="wargame-event-slide rounded-sm border border-accent-sunset/35 bg-accent-sunset/5 p-4"
      role="status"
      aria-live="polite"
      data-motion={motion}
    >
      <Eyebrow className="text-accent-sunset">Random event</Eyebrow>
      <p className="mt-2 font-sans text-body-sm text-ink">
        {headline.trim()}
        {detail ? (
          <>
            : <span className="text-body-mid">{detail}</span>
          </>
        ) : null}
      </p>
    </section>
  );
}