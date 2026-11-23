'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface ReconFeed {
  id: string;
  source: string;
  timestamp: string;
  location: string;
  observation: string;
  confidence: number;
  threat_level: 'critical' | 'high' | 'medium' | 'low';
}

export default function ElintPage() {
  const { data: reconData, loading, error, apiError, isDemoData } = useApiData<{ recon_feeds: ReconFeed[] }>('/api/recon', { recon_feeds: [] });

  const elintFeeds = (reconData?.recon_feeds || []).filter(f => f.source === 'SIGINT' || f.source === 'CYBER');

  return (
    <PageWrapper title="ELECTRONIC INTELLIGENCE (ELINT)" subtitle="SPECTRUM ANALYSIS // SIGNAL INTERCEPTION // EMITTER IDENTIFICATION" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-[11px]">DECRYPTING_SPECTRUM_STREAMS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">ELINT_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 gap-4">
          {elintFeeds.map((feed) => (
            <div key={feed.id} className="hud-panel p-6 border-l-4 border-l-accent-twilight/50 bg-white/5 hover:bg-white/10 transition-all group">
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-accent-twilight animate-pulse" />
                    <h3 className="text-sm font-normal text-ink uppercase tracking-caption-mono-sm">
                       Emitter Detected: {feed.location}
                    </h3>
                    <span className="px-2 py-0.5 bg-accent-twilight/10 border border-accent-twilight/30 text-[11px] text-accent-twilight font-normal uppercase">
                       {feed.source}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink/70 italic leading-relaxed">
                    "{feed.observation}"
                  </p>
                  <div className="text-[11px] text-body-mid font-mono uppercase tracking-tighter">
                    Timestamp: {feed.timestamp} // Confidence: {feed.confidence}%
                  </div>
                </div>

                <div className="md:w-48 shrink-0 flex flex-col justify-center items-end border-l border-hairline pl-8">
                   <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Threat Level</div>
                   <div className={`text-sm font-normal uppercase italic ${ feed.threat_level === 'critical' ? 'text-hostile' : feed.threat_level === 'high' ? 'text-accent-sunset' : 'text-accent-sunset' }`}>
                     {feed.threat_level}
                   </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="hud-panel p-6 space-y-4 border border-accent-twilight/20">
              <h4 className="text-[11px] font-normal text-accent-twilight uppercase tracking-caption-mono-sm">Frequency Sweep</h4>
              <div className="h-24 flex items-end gap-1 px-2">
                 {[40, 70, 45, 90, 65, 30, 85, 50, 95, 40, 60, 80].map((h, i) => (
                   <div key={i} className="flex-1 bg-accent-twilight/30 border border-accent-twilight/50 animate-pulse" style={{ height: `${h}%`, animationDelay: `${i * 100}ms` }} />
                 ))}
              </div>
              <div className="flex justify-between text-[11px] text-body-mid font-mono uppercase">
                 <span>2.0 GHz</span>
                 <span>18.0 GHz</span>
              </div>
           </div>

           <div className="md:col-span-2 hud-panel p-6 bg-accent-twilight/5 border border-accent-twilight/20">
              <h4 className="text-[11px] font-normal text-accent-twilight uppercase tracking-caption-mono-sm mb-2">Technical Analysis: Signal Scrutiny</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                ELINT focus remains on identifying the technical parameters of adversary electronic systems, including radars, surface-to-air missile systems, and aircraft. By analyzing pulse repetition frequency (PRF), pulse width, and scan patterns, KshetraNetra establishes a definitive electronic order of battle (EOB). Current intercepts suggest significant shifts in emission patterns within the 3rd Theater, indicating potential hardware upgrades or operational deception tactics.
              </p>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
