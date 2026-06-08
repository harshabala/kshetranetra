'use client';

import { useState } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';
import { isNuclearDomain } from '@/lib/wargame-domains';
import type { Choice } from '@/lib/wargame';
import { riskStyle } from '@/lib/wargame-ui';

interface DecisionDeckProps {
  choices: Choice[];
  allowFreetext: boolean;
  disabled: boolean;
  resolving: boolean;
  onSelectChoice: (choiceId: string) => void;
  onSubmitFreetext: (text: string) => Promise<void>;
}

export default function DecisionDeck({
  choices,
  allowFreetext,
  disabled,
  resolving,
  onSelectChoice,
  onSubmitFreetext,
}: DecisionDeckProps) {
  const [freetext, setFreetext] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFreetextSubmit = async () => {
    const trimmed = freetext.trim();
    if (!trimmed || disabled || submitting || resolving) return;
    setSubmitting(true);
    try {
      await onSubmitFreetext(trimmed);
      setFreetext('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChoiceSelect = (choiceId: string) => {
    if (disabled || resolving) return;
    setSelectedId(choiceId);
    onSelectChoice(choiceId);
  };

  const handleChoiceKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    choiceId: string
  ) => {
    if (disabled || resolving) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleChoiceSelect(choiceId);
    }
  };

  return (
    <section
      className="relative hud-panel overflow-hidden font-mono"
      aria-labelledby="decision-deck-heading"
      aria-busy={resolving}
    >
      <div className="border-b border-hairline bg-canvas-soft px-4 py-3">
        <Eyebrow id="decision-deck-heading" className="text-accent-breeze">
          Your orders
        </Eyebrow>
        <p className="mt-1 text-[10px] hud-text-readable">
          Select a course of action or issue a free-text order.
        </p>
      </div>

      <div className={`p-4 sm:p-5 ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
        <div
          role="group"
          aria-label="Course of action choices"
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
        >
          {choices.map((choice) => {
            const rc = riskStyle(choice.risk);
            const isSelected = selectedId === choice.id;
            const nuclear = isNuclearDomain(String(choice.domain));
            const descriptionId = `choice-desc-${choice.id}`;
            return (
              <button
                key={choice.id}
                type="button"
                disabled={disabled}
                aria-pressed={isSelected}
                aria-describedby={descriptionId}
                aria-label={`${choice.label}, ${choice.risk} risk, ${choice.domain}`}
                onClick={() => handleChoiceSelect(choice.id)}
                onKeyDown={(event) => handleChoiceKeyDown(event, choice.id)}
                className={`hud-focus-ring text-left rounded-sm border p-4 transition-all ${
                  nuclear ? 'border-hostile/50 bg-hostile/10' : `${rc.bg} ${rc.border}`
                } ${isSelected ? 'ring-1 ring-accent-breeze/50' : 'hover:opacity-90'}`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-normal text-ink">{choice.label}</span>
                  <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[7px] uppercase ${rc.badge}`}>
                    {choice.risk} risk
                  </span>
                </div>
                <p id={descriptionId} className="text-[9px] hud-text-readable">
                  {choice.description}
                </p>
                <span
                  className={`mt-2 inline-block text-[8px] uppercase tracking-caption-mono-sm ${
                    nuclear ? 'text-hostile' : 'hud-text-readable'
                  }`}
                >
                  {nuclear ? '☢ nuclear — release authority required' : choice.domain}
                </span>
              </button>
            );
          })}
        </div>

        {allowFreetext ? (
          <div className="mt-4 border-t border-hairline pt-4">
            <label className="block" htmlFor="wargame-freetext-order">
              <span className="text-[9px] uppercase tracking-caption-mono-sm hud-text-readable">
                Free-text order
              </span>
              <textarea
                id="wargame-freetext-order"
                value={freetext}
                onChange={(e) => setFreetext(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleFreetextSubmit();
                  }
                }}
                placeholder="Issue a custom order to your general staff…"
                className={`${knClasses.input} mt-2 h-24 resize-y text-body-sm`}
                disabled={disabled || submitting}
                aria-describedby="wargame-freetext-hint"
              />
            </label>
            <p id="wargame-freetext-hint" className="mt-1 text-[9px] hud-text-readable">
              Press Control+Enter or Command+Enter to submit.
            </p>
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline-sm"
                type="button"
                disabled={disabled || submitting || resolving || !freetext.trim()}
                onClick={() => void handleFreetextSubmit()}
              >
                {submitting || resolving ? 'Submitting…' : 'Submit order'}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {resolving ? (
        <div
          className="absolute inset-0 flex items-center justify-center bg-canvas/80 backdrop-blur-sm"
          role="status"
          aria-live="polite"
          aria-label="Executing orders"
        >
          <div className="hud-panel border border-accent-sunset/30 px-6 py-5 text-center">
            <div
              className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-accent-sunset border-t-transparent"
              aria-hidden
            />
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
              Executing orders…
            </p>
            <p className="mt-2 text-[10px] hud-text-readable">
              Adjudicating theater reactions and enemy counter-moves
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}