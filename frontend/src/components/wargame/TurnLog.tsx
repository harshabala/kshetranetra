'use client';

import { useMemo } from 'react';
import { WargameLog } from '@/components/WargameLog';
import type { GameTurnRecord } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

interface TurnLogProps {
  turns: GameTurnRecord[];
  playerSide?: string;
}

export default function TurnLog({ turns, playerSide }: TurnLogProps) {
  const entries = useMemo(() => {
    return turns.flatMap((record) => {
      const items: Array<{
        timestamp: string;
        turn: number;
        type: 'ORDER' | 'EXECUTION' | 'RESULT' | 'INTEL' | 'ADJUDICATION';
        actor: string;
        description: string;
        outcome?: string;
      }> = [];

      if (record.player_decision) {
        items.push({
          timestamp: new Date(record.created_at).toLocaleTimeString(),
          turn: record.turn_number,
          type: 'ORDER',
          actor: playerSide ? countryLabel(playerSide) : 'Commander',
          description: record.player_decision,
        });
      }

      items.push({
        timestamp: new Date(record.created_at).toLocaleTimeString(),
        turn: record.turn_number,
        type: 'INTEL',
        actor: 'Game Master',
        description: record.scene.situation,
      });

      if (record.scene.outcome) {
        items.push({
          timestamp: new Date(record.created_at).toLocaleTimeString(),
          turn: record.turn_number,
          type: 'RESULT',
          actor: 'Adjudication',
          description: `Theater outcome: ${record.scene.outcome}`,
          outcome: record.scene.outcome,
        });
      }

      return items;
    });
  }, [turns, playerSide]);

  return <WargameLog entries={entries} />;
}