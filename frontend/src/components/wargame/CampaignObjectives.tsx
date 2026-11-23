'use client';

import { Eyebrow } from '@/components/ui';
import type { Choice, Scene } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

interface CampaignObjectivesProps {
  scene: Scene;
  playerSide: string;
  cumulativeScore?: number;
}

function objectiveFromChoices(choices: Choice[]): string[] {
  return choices.slice(0, 3).map((c) => c.label);
}

export default function CampaignObjectives({
  scene,
  playerSide,
  cumulativeScore = 0,
}: CampaignObjectivesProps) {
  const objectives = objectiveFromChoices(scene.choices);

  return (
    <section className="hud-panel overflow-hidden">
      <div className="border-b border-hairline px-4 py-2">
        <Eyebrow className="text-accent-sunset">Campaign tracker</Eyebrow>
      </div>
      <div className="space-y-3 p-4 font-mono text-[11px]">
        <div className="flex flex-wrap justify-between gap-2 text-body-mid">
          <span>
            Commander: <span className="text-accent-breeze">{playerSide}</span> (
            {countryLabel(playerSide)})
          </span>
          <span>
            Score:{' '}
            <span className={cumulativeScore >= 0 ? 'text-accent-breeze' : 'text-hostile'}>
              {cumulativeScore >= 0 ? '+' : ''}
              {cumulativeScore}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-body-mid">
          <span>Escalation {scene.escalation_level}/10</span>
          <span>Turn {scene.turn}</span>
        </div>
        {objectives.length > 0 ? (
          <div className="border-t border-hairline pt-3">
            <p className="text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
              Open objectives
            </p>
            <ul className="mt-2 space-y-1.5">
              {objectives.map((obj) => (
                <li key={obj} className="text-body-mid">
                  ◇ {obj}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}