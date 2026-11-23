import { BlurFade } from '@/components/ui';
import CuratedCitations from '@/components/wargame/CuratedCitations';
import type { AdjudicationExplanation } from '@/lib/wargame';

export default function AdjudicationReveal({
  adjudication,
}: {
  adjudication?: AdjudicationExplanation | null;
}) {
  if (!adjudication) return null;

  return (
    <BlurFade duration={0.3} delay={0.05}>
      <section className="hud-panel border-accent-sunset/25 bg-canvas-soft p-4" aria-label="Adjudication explanation">
        <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">White cell · adjudication</p>
        {adjudication.rationale.length ? (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="Binding adjudication factors">
            {[
              ['Force', adjudication.force_modifier], ['Terrain', adjudication.terrain_modifier],
              ['Logistics', adjudication.logistics_modifier], ['Doctrine', adjudication.doctrine_modifier],
              ['Bounded roll', adjudication.roll], ['Success probability', adjudication.success_probability],
            ].map(([name, value]) => <li key={String(name)} className="rounded-sm border border-hairline p-2"><span className="font-mono text-[11px] text-ink">{name}</span><span className={Number(value) >= 0 ? 'ml-2 font-mono text-[11px] text-accent-breeze' : 'ml-2 font-mono text-[11px] text-hostile'}>{name === 'Success probability' ? `${Math.round(Number(value) * 100)}%` : `${Number(value) >= 0 ? '+' : ''}${value}`}</span></li>)}
          </ul>
        ) : null}
        {adjudication.rationale.length ? <ul className="mt-3 space-y-1 text-body-sm hud-text-readable" aria-label="Adjudication rationale">{adjudication.rationale.map((reason) => <li key={reason}>▸ {reason}</li>)}</ul> : null}
      </section>
    </BlurFade>
  );
}
