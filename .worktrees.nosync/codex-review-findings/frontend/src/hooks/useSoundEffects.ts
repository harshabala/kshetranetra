import { useEffect, useRef, useState } from 'react';
import { SimulationEvent } from '@/lib/types';
import { 
  initAudio, 
  isMuted, 
  toggleMute, 
  playMilitarySound, 
  playDiplomaticSound, 
  playEconomicSound, 
  playIntelligenceSound, 
  playCriticalSound 
} from '@/lib/sounds';

export function useSoundEffects(activeSteps: SimulationEvent[]) {
  const [muted, setMuted] = useState(true); // Default to muted until hydration checks localStorage
  const prevEventCountRef = useRef(0);

  useEffect(() => {
    // Check initial mute state
    setMuted(isMuted());
  }, []);

  useEffect(() => {
    // Total events across all current steps
    const currentEventCount = activeSteps.reduce((sum, step) => sum + step.events.length, 0);

    if (currentEventCount > prevEventCountRef.current) {
      // New event appeared
      const latestStep = activeSteps[activeSteps.length - 1];
      const latestEvent = latestStep?.events[latestStep.events.length - 1];
      
      if (latestEvent && !isMuted()) {
        const t = (latestEvent.action_type || latestEvent.event_type || "").toLowerCase();
        const sev = latestEvent.severity || 0;
        
        if (sev >= 4) {
          playCriticalSound();
        } else if (t.includes('military') || t.includes('kinetic')) {
          playMilitarySound();
        } else if (t.includes('diplomatic')) {
          playDiplomaticSound();
        } else if (t.includes('economic')) {
          playEconomicSound();
        } else if (t.includes('intel') || t.includes('c4isr')) {
          playIntelligenceSound();
        } else {
          // Fallback
          playDiplomaticSound();
        }
      }
    }

    prevEventCountRef.current = currentEventCount;
  }, [activeSteps]);

  const handleToggleMute = () => {
    initAudio(); // Required to unlock audioCtx on first gesture
    const currentMute = toggleMute();
    setMuted(currentMute);
  };

  return {
    muted,
    toggleMute: handleToggleMute
  };
}
