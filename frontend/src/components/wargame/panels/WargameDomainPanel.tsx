'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Eyebrow } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { DOMAIN_CODEX_PATHS, codexHref } from '@/lib/codex-catalog';
import { domainLabel } from '@/lib/wargame-domains';
import type { ForceStatus, Scene } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

interface WargameDomainPanelProps {
  domain: string;
  scene: Scene;
  playerSide: string;
  children?: ReactNode;
}

function ForceStrip({
  forces,
  playerSide,
}: {
  forces: Record<string, ForceStatus>;
  playerSide: string;
}) {
  const entries = Object.entries(forces).slice(0, 4);
  return (
    <div className="mt-3 space-y-2">
      {entries.map(([code, status]) => (
        <div key={code} className="flex items-center justify-between gap-2 font-mono text-[11px]">
          <span className={code === playerSide ? 'text-accent-breeze' : 'text-body-mid'}>
            {code} · {countryLabel(code)}
          </span>
          <span className="text-body-mid">{Math.round(status.readiness * 100)}% ready</span>
        </div>
      ))}
    </div>
  );
}

export function WargameLandPanel({ scene, playerSide }: { scene: Scene; playerSide: string }) {
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Ground maneuver and border posture in {scene.map.focus_region}.
      </p>
      <ForceStrip forces={scene.forces_status} playerSide={playerSide} />
    </div>
  );
}

export function WargameAirPanel({ scene, playerSide }: { scene: Scene; playerSide: string }) {
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Air defense, ISR, and strike packages — escalation {scene.escalation_level}/10.
      </p>
      <ForceStrip forces={scene.forces_status} playerSide={playerSide} />
      <ul className="mt-3 space-y-1 font-mono text-[11px] text-body-mid">
        {scene.map.highlights.slice(0, 3).map((h) => (
          <li key={h.label}>▸ {h.label}</li>
        ))}
      </ul>
    </div>
  );
}

export function WargameNavalPanel({ scene }: { scene: Scene }) {
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Maritime posture and sea lines of communication near {scene.map.focus_region}.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {['PATROL', 'ESCORT', 'STRIKE'].map((lane) => (
          <div
            key={lane}
            className="rounded-sm border border-hairline bg-canvas-soft px-2 py-3 text-center font-mono text-[11px] text-body-mid"
          >
            {lane}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WargameCyberPanel({ scene, playerSide }: { scene: Scene; playerSide: string }) {
  const opponent = Object.keys(scene.forces_status).find((c) => c !== playerSide);
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Active cyber contest — grid, C2, and ISR nodes under pressure.
      </p>
      <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-body-mid">
        <li className="text-accent-sunset">▸ Offensive packages: critical infrastructure probes</li>
        <li>▸ Defensive posture: {playerSide} national cyber command</li>
        {opponent ? <li>▸ Attributed activity: {opponent} state-linked actors</li> : null}
      </ul>
    </div>
  );
}

export function WargameSpacePanel({ scene }: { scene: Scene }) {
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Satellite ISR and space-domain awareness for {scene.map.focus_region}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] uppercase text-body-mid">
        {['ISR PASS', 'COMMS', 'GPS CONTEST'].map((tag) => (
          <span key={tag} className="rounded-sm border border-hairline px-2 py-1">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

interface NuclearArsenalRow {
  country: string;
  total_warheads: number;
  deployed?: number;
  doctrine?: string;
}

export function WargameNuclearPanel({
  scene,
  playerSide,
}: {
  scene: Scene;
  playerSide: string;
}) {
  const { data: arsenals } = useApiData<NuclearArsenalRow[]>('/api/nuclear', []);
  const belligerents = Object.keys(scene.forces_status);
  const rows = (arsenals || []).filter((a) => {
    const code = a.country.length === 3 ? a.country : a.country.slice(0, 3).toUpperCase();
    return belligerents.some((b) => b.toUpperCase() === code.toUpperCase());
  });

  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Strategic forces at escalation {scene.escalation_level}/10 — release authority gated.
      </p>
      <div className="mt-3 space-y-2">
        {rows.length > 0 ? (
          rows.map((row) => (
            <div
              key={row.country}
              className="rounded-sm border border-hostile/30 bg-hostile/5 px-3 py-2"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className={row.country.startsWith(playerSide) ? 'text-accent-breeze' : 'text-ink'}>
                  {row.country}
                </span>
                <span className="text-hostile">☢ {row.total_warheads.toLocaleString()}</span>
              </div>
              {row.doctrine ? (
                <p className="mt-1 text-[11px] text-body-mid">{row.doctrine}</p>
              ) : null}
            </div>
          ))
        ) : (
          <p className="font-mono text-[11px] text-body-mid">
            Arsenal data loading — adjudication uses seed nuclear datasets.
          </p>
        )}
      </div>
    </div>
  );
}

export function WargameDiplomacyPanel({ scene, playerSide }: { scene: Scene; playerSide: string }) {
  const diplomaticChoices = scene.choices.filter((c) => String(c.domain).toLowerCase() === 'diplomacy');
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Hotlines, alliances, and public messaging tracks for {playerSide}.
      </p>
      {diplomaticChoices.length > 0 ? (
        <ul className="mt-3 space-y-1 font-mono text-[11px] text-body-mid">
          {diplomaticChoices.map((c) => (
            <li key={c.id}>▸ {c.label}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 font-mono text-[11px] text-body-mid">No open diplomatic COAs this turn.</p>
      )}
    </div>
  );
}

export function WargameEconomicPanel({ scene }: { scene: Scene }) {
  return (
    <div>
      <p className="text-[11px] text-body-mid">
        Sanctions, trade interdiction, and economic pressure on belligerents.
      </p>
      <p className="mt-3 font-mono text-[11px] text-body-mid">
        Score pressure: {scene.score_delta >= 0 ? '+' : ''}
        {scene.score_delta} this turn
      </p>
    </div>
  );
}

export default function WargameDomainPanelShell({
  domain,
  scene,
  playerSide,
  children,
}: WargameDomainPanelProps) {
  const codexPath = DOMAIN_CODEX_PATHS[domain.toLowerCase()];
  return (
    <article className="hud-panel overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2">
        <Eyebrow className="text-accent-breeze">{domainLabel(domain)}</Eyebrow>
        {codexPath ? (
          <Link
            href={codexHref(codexPath)}
            className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid transition hover:text-accent-breeze"
          >
            Open in Codex →
          </Link>
        ) : null}
      </div>
      <div className="p-4">{children}</div>
    </article>
  );
}