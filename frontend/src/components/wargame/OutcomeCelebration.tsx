'use client';

import { isCelebrationOutcome } from '@/lib/wargame-ui';

const CONFETTI_COLORS: Record<string, string[]> = {
  victory: ['#a0c3ec', '#c4b5fd', '#ffffff', '#48afff'],
  stalemate: ['#ff7a17', '#ffc285', '#ffbf00', '#ffffff'],
};

interface OutcomeCelebrationProps {
  outcome: string;
}

export default function OutcomeCelebration({ outcome }: OutcomeCelebrationProps) {
  if (!isCelebrationOutcome(outcome)) {
    return null;
  }

  const colors = CONFETTI_COLORS[outcome] ?? CONFETTI_COLORS.stalemate;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden" aria-hidden>
      {Array.from({ length: 14 }).map((_, index) => {
        const left = 4 + ((index * 37) % 92);
        const delay = (index % 5) * 0.12;
        const color = colors[index % colors.length];
        return (
          <span
            key={`confetti-${index}`}
            className="wargame-confetti-piece"
            style={{
              left: `${left}%`,
              backgroundColor: color,
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}
    </div>
  );
}