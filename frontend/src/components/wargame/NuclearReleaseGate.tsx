'use client';

import { Button, Eyebrow } from '@/components/ui';
import WargameMotionOverlay from '@/components/wargame/WargameMotionOverlay';
import type { Choice } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

interface NuclearReleaseGateProps {
  open: boolean;
  choice: Choice;
  playerSide: string;
  escalationLevel: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function NuclearReleaseGate({
  open,
  choice,
  playerSide,
  escalationLevel,
  onConfirm,
  onCancel,
}: NuclearReleaseGateProps) {
  return (
    <WargameMotionOverlay
      open={open}
      zIndexClass="z-[70]"
      className="bg-canvas/90 backdrop-blur-md px-4"
      role="alertdialog"
      aria-label="Nuclear order confirmation"
    >
      <div className="hud-panel wargame-modal-panel w-full border border-hostile/50 p-6">
        <Eyebrow className="text-hostile">Release authority required</Eyebrow>
        <h2 className="mt-2 font-mono text-[13px] uppercase tracking-caption-mono-sm text-ink">
          Nuclear order confirmation
        </h2>
        <p className="mt-4 font-sans text-body-sm leading-relaxed text-body">
          You are about to issue a <span className="text-hostile">nuclear-domain</span> order
          as {playerSide} ({countryLabel(playerSide)}) at escalation {escalationLevel}/10.
        </p>
        <div className="mt-4 rounded-sm border border-hostile/30 bg-hostile/5 p-4">
          <p className="font-mono text-[11px] text-ink">{choice.label}</p>
          <p className="mt-2 text-[10px] text-body-mid">{choice.description}</p>
        </div>
        <p className="mt-4 font-mono text-[10px] leading-relaxed text-accent-sunset">
          This action may trigger strategic retaliation adjudication using live arsenal data.
          Confirm only if you intend to cross the nuclear threshold.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="outline-sm" type="button" onClick={onCancel}>
            Hold fire
          </Button>
          <Button
            variant="primary"
            type="button"
            onClick={onConfirm}
            className="border-hostile bg-hostile/90 text-canvas hover:bg-hostile"
          >
            Confirm release authority
          </Button>
        </div>
      </div>
    </WargameMotionOverlay>
  );
}