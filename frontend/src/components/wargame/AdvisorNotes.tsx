import CuratedCitations from '@/components/wargame/CuratedCitations';
import type { AdvisorNote } from '@/lib/wargame';

export default function AdvisorNotes({ note }: { note?: AdvisorNote | null }) {
  if (!note) return null;

  return (
    <section className="hud-panel border-accent-breeze/25 bg-canvas-soft p-4" aria-label="Advisor notes">
      <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-breeze">Analyst cell · advisor notes</p>
      <p className="mt-3 border-l-2 border-accent-breeze/40 pl-3 text-body-sm hud-text-readable">{note.summary}</p>
      <CuratedCitations citations={note.citations} />
    </section>
  );
}
