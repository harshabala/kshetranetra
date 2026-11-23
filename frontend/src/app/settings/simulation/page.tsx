'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import LLMSettingsPanel from '@/components/settings/LLMSettingsPanel';
import ImageSettingsPanel from '@/components/settings/ImageSettingsPanel';
import VideoSettingsPanel from '@/components/settings/VideoSettingsPanel';

const TABS = [
  { id: 'simulation', label: 'Simulation', subtitle: 'LLM game master for live runs' },
  { id: 'image', label: 'Image generation', subtitle: 'Per-turn theater art' },
  { id: 'video', label: 'Video generation', subtitle: 'Cinematic recap reels' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function isTabId(value: string | null): value is TabId {
  return TABS.some((tab) => tab.id === value);
}

function SimulationSettingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get('tab');
  const activeTab: TabId = isTabId(tabParam) ? tabParam : 'simulation';

  const activeMeta = useMemo(
    () => TABS.find((tab) => tab.id === activeTab) ?? TABS[0],
    [activeTab]
  );

  function selectTab(tab: TabId) {
    router.replace(`/settings/simulation?tab=${tab}`);
  }

  return (
    <PageWrapper
      title="Simulation Engine"
      subtitle="LLM, image, and video providers for wargame play"
    >
      <div className="max-w-2xl space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-hairline pb-4">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`rounded-full border px-4 py-2 font-mono text-[11px] tracking-caption-mono-sm transition ${
                  active
                    ? 'border-accent-sunset bg-accent-sunset/10 text-accent-sunset'
                    : 'border-hairline text-body-mid hover:border-white/25 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-sm text-body-mid">{activeMeta.subtitle}</p>

        {activeTab === 'simulation' && <LLMSettingsPanel />}
        {activeTab === 'image' && <ImageSettingsPanel />}
        {activeTab === 'video' && <VideoSettingsPanel />}
      </div>
    </PageWrapper>
  );
}

export default function SimulationSettingsPage() {
  return (
    <Suspense
      fallback={
        <PageWrapper title="Simulation Engine" subtitle="Loading settings…">
          <div className="font-mono text-body-sm text-body-mid">Loading…</div>
        </PageWrapper>
      }
    >
      <SimulationSettingsContent />
    </Suspense>
  );
}