import dynamic from 'next/dynamic';
import { importWithRetry } from '@/lib/import-retry';

function loadTacticalMap() {
  return importWithRetry(() => import('@/components/TacticalMap'));
}

function loadGlobe() {
  return importWithRetry(() => import('@/components/Globe'));
}

/** Code-split heavy map/globe bundles — load only when rendered. */
export const DynamicTacticalMap = dynamic(loadTacticalMap, {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[320px] items-center justify-center font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset">
      LOADING TACTICAL MAP…
    </div>
  ),
});

export const DynamicGlobe = dynamic(loadGlobe, {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[400px] items-center justify-center font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset">
      LOADING GLOBE…
    </div>
  ),
});