import type { CausalEntry } from '@/lib/wargame';

interface CausalChainProps {
  record: CausalEntry[];
}

/** After-action section: each order and the state changes recorded for it. */
export default function CausalChain({ record }: CausalChainProps) {
  if (record.length === 0) return null;
  return (
    <section aria-label="What your decisions caused" data-testid="causal-chain">
      <h3 className="font-mono text-[12px] uppercase tracking-caption-mono-sm text-body-mid">
        What your decisions caused
      </h3>
      <ol className="mt-3 space-y-3">
        {record.map((entry) => (
          <li key={entry.turn} className="rounded-sm border border-hairline p-3">
            <p className="font-mono text-body-sm text-body-strong">
              Turn {entry.turn}: {entry.decision.text}
            </p>
            {entry.effects.length > 0 ? (
              <ul className="mt-1 list-disc pl-5 font-mono text-body-sm text-body-mid">
                {entry.effects.map((effect, i) => (
                  <li key={`${effect.kind}-${i}`}>{effect.text}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 font-mono text-body-sm text-body-mid">No recorded change in state.</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
