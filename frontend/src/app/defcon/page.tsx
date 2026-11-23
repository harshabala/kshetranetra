'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import DefconResponsePanel from '@/components/DefconResponsePanel';
import GlobalResponseTimeline from '@/components/GlobalResponseTimeline';

import { useApiData } from '@/hooks/useApiData';

const FALLBACK_SYSTEMS = [
  {
    "system_name": "DEFCON",
    "origin": "USA",
    "levels": [
      {"level": 5, "name": "Normal", "description": "Peacetime readiness.", "color": HUD.green},
      {"level": 4, "name": "Increased Intelligence", "description": "Increased reach and security.", "color": HUD.cyan},
      {"level": 3, "name": "Force Readiness", "description": "Air Force ready to mobilize in 15 mins.", "color": HUD.amber},
      {"level": 2, "name": "Next Step to Nuclear War", "description": "Armed forces ready to deploy in 6 hours.", "color": "#ff6b00"},
      {"level": 1, "name": "Maximum Readiness", "description": "Nuclear war is imminent or has begun.", "color": HUD.red}
    ],
    "current_status": 2
  },
  {
    "system_name": "Combat Duty",
    "origin": "RUS",
    "levels": [
      {"level": "Constant", "name": "Constant", "description": "Normal peacetime operations.", "color": HUD.green},
      {"level": "Elevated", "name": "Elevated", "description": "Increased readiness, staff recalls.", "color": HUD.cyan},
      {"level": "Military Danger", "name": "Military Danger", "description": "Preparation for immediate engagement.", "color": HUD.amber},
      {"level": "Full", "name": "Full", "description": "Highest level of readiness for strategic forces.", "color": HUD.red}
    ],
    "current_status": "Elevated"
  },
  {
    "system_name": "Bikini State",
    "origin": "GBR",
    "levels": [
      {"level": "White", "name": "White", "description": "No information of specific threat.", "color": HUD.green},
      {"level": "Black", "name": "Black", "description": "Assessment of unlikely but possible threat.", "color": HUD.cyan},
      {"level": "Black Special", "name": "Black Special", "description": "Likely threat against specific targets.", "color": HUD.amber},
      {"level": "Amber", "name": "Amber", "description": "Threat is specific and imminent.", "color": "#ff6b00"},
      {"level": "Red", "name": "Red", "description": "Attack is occurring or expected immediately.", "color": HUD.red}
    ],
    "current_status": "Black"
  }
];

export default function DefconPage() {
  const { data: systemsData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/alerts', FALLBACK_SYSTEMS);
  const { data: timelineData } = useApiData<any[]>('/api/global-response/timeline', []);

  return (
    <PageWrapper title="READY STATE" subtitle="GLOBAL READINESS POSTURE & INTER-GOVERNMENTAL ALERT MAPPING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">SYNCING_GLOBAL_POSTURE...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">UPLINK_SYNC_FAILURE: {error}</div>}

        <div className="bg-canvas-soft border border-accent-sunset/20 p-5 text-accent-sunset text-[11px] leading-relaxed uppercase font-mono">
          <span className="font-normal block mb-2 tracking-caption-mono-sm leading-none text-ink">// PROTOCOL NOTICE</span>
          DEFCON status is determined by the Joint Chiefs of Staff. Display reflects estimated real-time posture shifts based on intercepted SIGINT and public military movement declarations.
        </div>

        <DefconResponsePanel systems={(systemsData || FALLBACK_SYSTEMS) as any} />

        <div className="pt-8 border-t border-hairline grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <GlobalResponseTimeline events={timelineData || undefined} />
          </div>
          <div className="space-y-4">
            <h4 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm leading-none">System Cross-Compatibility</h4>
            <p className="text-[11px] text-body-mid leading-relaxed italic normal-case">
              While terminology differs between nations, the underlying readiness tiers remain analogous. DEFCON 2 typically triggers Russian "Elevated" or "Military Danger" shifts as strategic parity is maintained.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
