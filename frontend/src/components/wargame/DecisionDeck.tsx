'use client';

import { useState } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';
import type { Choice } from '@/lib/wargame';
import { riskStyle } from '@/lib/wargame-ui';

interface DecisionDeckProps {
  choices: Choice[];
  allowFreetext: boolean;
  disabled: boolean;
  resolving: boolean;
  onSelectChoice: (choiceId: string) => void;
  onSubmitFreetext: (text: string) => void;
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

  const handleFreetextSubmit = () => {
    const trimmed = freetext.trim();
    if (!trimmed || disabled) return;
    onSubmitFreetext(trimmed);
    setFreetext('');
  };

  return (
    <section className="relative hud-panel overflow-hidden font-mono">
      <div className="border-b border-hairline bg-canvas-soft px-4 py-3">
        <Eyebrow className="text-accent-breeze">Your orders</Eyebrow>
        <p className="mt-1 text-[10px] text-body-mid">
          Select a course of action or issue a free-text order.
        </p>
      </div>

      <div className={`p-4 sm:p-5 ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {choices.map((choice) => {
            const rc = riskStyle(choice.risk);
            const isSelected = selectedId === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setSelectedId(choice.id);
                  onSelectChoice(choice.id);
                }}
                className={`text-left rounded-sm border p-4 transition-all ${rc.bg} ${rc.border} ${
                  isSelected ? 'ring-1 ring-accent-breeze/50' : 'hover:opacity-90'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-normal text-ink">{choice.label}</span>
                  <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[7px] uppercase ${rc.badge}`}>
                    {choice.risk} risk
                  </span>
                </div>
                <p className="text-[9px] text-body-mid">{choice.description}</p>
                <span className="mt-2 inline-block text-[8px] uppercase tracking-caption-mono-sm text-body-mid">
                  {choice.domain}
                </span>
              </button>
            );
          })}
        </div>

        {allowFreetext ? (
          <div className="mt-4 border-t border-hairline pt-4">
            <label className="block">
              <span className="text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
                Free-text order
              </span>
              <textarea
                value={freetext}
                onChange={(e) => setFreetext(e.target.value)}
                placeholder="Issue a custom order to your general staff…"
                className={`${knClasses.input} mt-2 h-24 resize-y text-body-sm`}
                disabled={disabled}
              />
            </label>
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline-sm"
                type="button"
                disabled={disabled || !freetext.trim()}
                onClick={handleFreetextSubmit}
              >
                Submit order
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {resolving ? (
        <div className="absolute inset-0 flex items-center justify-center bg-canvas/80 backdrop-blur-sm">
          <div className="hud-panel border border-accent-sunset/30 px-6 py-5 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-accent-sunset border-t-transparent" />
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
              Resolving your orders…
            </p>
            <p className="mt-2 text-[10px] text-body-mid">
              Game master adjudicating theater reactions
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}