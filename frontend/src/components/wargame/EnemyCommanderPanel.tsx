import CuratedCitations from '@/components/wargame/CuratedCitations';
import type { EnemyCommanderAssessment } from '@/lib/wargame';

export default function EnemyCommanderPanel({
  assessment,
}: {
  assessment?: EnemyCommanderAssessment | null;
}) {
  if (!assessment) return null;

  return (
    <section className="hud-panel border-hostile/25 bg-canvas-soft p-4" aria-label="Enemy commander assessment">
      <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-hostile">Red cell · {assessment.actor}</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-sm border border-hairline p-3">
          <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">Most likely course of action</p>
          <p className="mt-1 text-body-sm hud-text-readable">{assessment.mlcoa.summary}</p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">{assessment.mlcoa.domain} · {assessment.mlcoa.risk} risk</p>
        </div>
        <div className="rounded-sm border border-hairline p-3">
          <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-hostile">Most dangerous course of action</p>
          <p className="mt-1 text-body-sm hud-text-readable">{assessment.mdcoa.summary}</p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">{assessment.mdcoa.domain} · {assessment.mdcoa.risk} risk</p>
        </div>
      </div>
      {assessment.rationale ? <p className="mt-3 border-l-2 border-hostile/40 pl-3 text-body-sm hud-text-readable">{assessment.rationale}</p> : null}
    </section>
  );
}
