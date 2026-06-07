import dynamic from 'next/dynamic';

/** Code-split heavy map/globe bundles — load only when rendered. */
export const DynamicTacticalMap = dynamic(
  () => import('@/components/TacticalMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[320px] items-center justify-center font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset">
        LOADING TACTICAL MAP…
      </div>
    ),
  }
);

export const DynamicGlobe = dynamic(
  () => import('@/components/Globe'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[400px] items-center justify-center font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset">
        LOADING GLOBE…
      </div>
    ),
  }
);