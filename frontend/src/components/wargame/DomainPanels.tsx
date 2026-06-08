'use client';

import { useMemo, useState } from 'react';
import { Eyebrow } from '@/components/ui';
import WargameDomainPanelShell, {
  WargameAirPanel,
  WargameCyberPanel,
  WargameDiplomacyPanel,
  WargameEconomicPanel,
  WargameLandPanel,
  WargameNavalPanel,
  WargameNuclearPanel,
  WargameSpacePanel,
} from '@/components/wargame/panels/WargameDomainPanel';
import { domainLabel, normalizeActiveDomains } from '@/lib/wargame-domains';
import type { Scene } from '@/lib/wargame';

interface DomainPanelsProps {
  scene: Scene;
  playerSide: string;
}

function DomainPanelContent({
  domain,
  scene,
  playerSide,
}: {
  domain: string;
  scene: Scene;
  playerSide: string;
}) {
  return (
    <WargameDomainPanelShell domain={domain} scene={scene} playerSide={playerSide}>
      {domain === 'land' ? <WargameLandPanel scene={scene} playerSide={playerSide} /> : null}
      {domain === 'air' ? <WargameAirPanel scene={scene} playerSide={playerSide} /> : null}
      {domain === 'naval' ? <WargameNavalPanel scene={scene} /> : null}
      {domain === 'cyber' ? <WargameCyberPanel scene={scene} playerSide={playerSide} /> : null}
      {domain === 'space' ? <WargameSpacePanel scene={scene} /> : null}
      {domain === 'nuclear' ? (
        <WargameNuclearPanel scene={scene} playerSide={playerSide} />
      ) : null}
      {domain === 'diplomacy' ? (
        <WargameDiplomacyPanel scene={scene} playerSide={playerSide} />
      ) : null}
      {domain === 'economic' ? <WargameEconomicPanel scene={scene} /> : null}
    </WargameDomainPanelShell>
  );
}

export default function DomainPanels({ scene, playerSide }: DomainPanelsProps) {
  const domains = useMemo(
    () => normalizeActiveDomains(scene.active_domains),
    [scene.active_domains]
  );
  const [openDomain, setOpenDomain] = useState<string | null>(domains[0] ?? null);

  if (!domains.length) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent-breeze/20 to-transparent" />
        <Eyebrow className="text-body-mid">Active domains</Eyebrow>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent-breeze/20 to-transparent" />
      </div>

      <div className="flex flex-wrap gap-2">
        {domains.map((domain) => (
          <span
            key={domain}
            className="rounded-sm border border-accent-breeze/30 bg-accent-breeze/5 px-2 py-1 font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze"
          >
            {domainLabel(domain)}
          </span>
        ))}
      </div>

      <div className="space-y-2 md:hidden">
        {domains.map((domain) => {
          const isOpen = openDomain === domain;
          return (
            <div key={`mobile-${scene.turn}-${domain}`} className="hud-panel overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenDomain(isOpen ? null : domain)}
                className="flex w-full items-center justify-between px-4 py-3 font-mono text-[12px] uppercase tracking-caption-mono-sm text-ink"
              >
                {domainLabel(domain)}
                <span className="text-body-mid">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen ? (
                <div className="border-t border-hairline p-3">
                  <DomainPanelContent domain={domain} scene={scene} playerSide={playerSide} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="hidden gap-3 md:grid md:grid-cols-2 xl:grid-cols-3">
        {domains.map((domain) => (
          <DomainPanelContent
            key={`${scene.turn}-${domain}`}
            domain={domain}
            scene={scene}
            playerSide={playerSide}
          />
        ))}
      </div>
    </section>
  );
}