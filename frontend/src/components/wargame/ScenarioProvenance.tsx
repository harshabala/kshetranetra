import { useEffect, useState } from 'react';
import { getIntelFreshness, type IntelFreshness } from '@/lib/api';
import type { Citation, LadderState, TriggerCard } from '@/lib/wargame';

interface ScenarioProvenanceProps {
  trigger?: TriggerCard | null;
  ladderState?: LadderState | null;
  /** The curated pack's declared primary dyad, if it has live intelligence. */
  dyad?: string | null;
}

function confidenceLabel(confidence: Citation['confidence']) {
  return `${confidence.charAt(0).toUpperCase()}${confidence.slice(1)} confidence`;
}

function Citations({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;

  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label="Sources">
      {citations.map((citation) => (
        <li key={citation.key} className="font-mono text-[11px] hud-text-readable">
          {citation.url ? (
            <a
              href={citation.url}
              target="_blank"
              rel="noreferrer"
              className="hud-focus-ring text-accent-breeze underline decoration-accent-breeze/50 underline-offset-2 hover:text-ink"
            >
              {citation.title || citation.key}
            </a>
          ) : (
            <span>{citation.title || citation.key}</span>
          )}
          <span className="ml-1 text-body-mid">· {confidenceLabel(citation.confidence)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function ScenarioProvenance({ trigger, ladderState, dyad }: ScenarioProvenanceProps) {
  const [freshness, setFreshness] = useState<IntelFreshness | null>(null);

  useEffect(() => {
    let active = true;
    setFreshness(null);
    if (!dyad) return () => { active = false; };
    getIntelFreshness(dyad).then((value) => {
      if (active) setFreshness(value);
    }).catch(() => {
      // Safe degradation: authored provenance remains usable without live data.
      if (active) setFreshness({ dyad, label: 'UNAVAILABLE', staleness_days: null, collected_on: null });
    });
    return () => { active = false; };
  }, [dyad]);

  if (!trigger && !ladderState) return null;

  return (
    <section
      className="grid gap-3 rounded-sm border border-accent-breeze/25 bg-canvas-soft p-3 lg:grid-cols-2"
      aria-label="Curated scenario context"
    >
      {freshness ? (
        <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid lg:col-span-2" aria-label="Live intelligence freshness">
          Intel {freshness.label}{freshness.staleness_days === null ? '' : ` · ${freshness.staleness_days}d old`}
        </p>
      ) : null}
      {trigger ? (
        <div>
          <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze">
            Selected crisis trigger
          </p>
          <h2 className="mt-1 font-mono text-[12px] text-ink">{trigger.title}</h2>
          <p className="mt-1 text-body-sm hud-text-readable">{trigger.summary}</p>
          <Citations citations={trigger.citations} />
        </div>
      ) : null}

      {ladderState ? (
        <div className={trigger ? 'border-t border-hairline pt-3 lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0' : ''}>
          <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
            Authored escalation rung
          </p>
          <h2 className="mt-1 font-mono text-[12px] text-ink">
            Rung {ladderState.rung} · {ladderState.label}
          </h2>
          <p className="mt-1 text-body-sm hud-text-readable">{ladderState.description}</p>
          {ladderState.off_ramps?.length ? (
            <div className="mt-2">
              <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze">
                Available off-ramps
              </p>
              <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Available de-escalation options">
                {ladderState.off_ramps.map((offRamp) => (
                  <li key={offRamp} className="rounded-sm border border-accent-breeze/30 bg-accent-breeze/5 px-2 py-1 font-mono text-[11px] text-ink">
                    {offRamp}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Citations citations={ladderState.citations} />
        </div>
      ) : null}
    </section>
  );
}
