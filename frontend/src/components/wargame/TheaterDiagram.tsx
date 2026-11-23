'use client';

import { useId, type CSSProperties } from 'react';
import type { MapState } from '@/lib/wargame';

const INTENSITY_COLORS: Record<string, string> = {
  low: '#48afff',
  medium: '#ffbf00',
  high: '#ff4d6d',
  critical: '#ff0000',
};

interface TheaterDiagramProps {
  map: MapState;
  className?: string;
  caption?: string;
  showCaption?: boolean;
  highlightPulseKey?: number;
}

export default function TheaterDiagram({
  map,
  className = '',
  caption = 'Diagrammatic theater',
  showCaption = true,
  highlightPulseKey = 0,
}: TheaterDiagramProps) {
  const patternId = useId();
  const highlights = map.highlights.slice(0, 6);
  const pulseHighlights = highlightPulseKey > 0;

  return (
    <div
      className={`relative flex h-full min-h-[180px] flex-col overflow-hidden bg-gradient-to-br from-canvas via-canvas-soft to-canvas ${className}`}
    >
      <svg
        viewBox="0 0 400 240"
        className="h-full w-full flex-1"
        role="img"
        aria-label={`Diagram of ${map.focus_region}`}
      >
        <defs>
          <pattern id={patternId} width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="400" height="240" fill={`url(#${patternId})`} />
        <rect
          x="24"
          y="24"
          width="352"
          height="192"
          rx="4"
          fill="rgba(255,255,255,0.03)"
          stroke="rgba(255,255,255,0.16)"
        />
        {highlights.map((highlight, index) => {
          const x = 80 + (index % 3) * 110;
          const y = 70 + Math.floor(index / 3) * 80;
          const color = INTENSITY_COLORS[highlight.intensity] ?? INTENSITY_COLORS.medium;
          return (
            <g key={`${highlight.region}-${index}-${highlightPulseKey}`}>
              <circle
                cx={x}
                cy={y}
                r="28"
                fill={color}
                fillOpacity="0.15"
                stroke={color}
                strokeOpacity="0.55"
                className={pulseHighlights ? 'wargame-diagram-highlight-pulse' : undefined}
                style={
                  {
                    transformOrigin: `${x}px ${y}px`,
                    '--highlight-index': index,
                  } as CSSProperties
                }
              />
              <circle cx={x} cy={y} r="6" fill={color} />
              <text
                x={x}
                y={y + 44}
                textAnchor="middle"
                fill="rgba(255,255,255,0.75)"
                fontSize="11"
                fontFamily="monospace"
              >
                {highlight.label.slice(0, 22)}
              </text>
            </g>
          );
        })}
        <text x="200" y="22" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="11" fontFamily="monospace">
          {map.focus_region.toUpperCase()}
        </text>
      </svg>
      {showCaption ? (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas/95 to-transparent px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
            {caption}
          </p>
        </div>
      ) : null}
    </div>
  );
}