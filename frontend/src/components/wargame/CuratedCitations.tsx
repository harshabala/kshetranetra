import type { Citation } from '@/lib/wargame';

function confidenceLabel(confidence: Citation['confidence']) {
  return `${confidence.charAt(0).toUpperCase()}${confidence.slice(1)} confidence`;
}

export default function CuratedCitations({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;

  return (
    <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1" aria-label="Sources">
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
