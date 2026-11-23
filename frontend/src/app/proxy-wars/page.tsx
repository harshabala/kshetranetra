'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import ProxyWarMap from '@/components/ProxyWarMap';
import { useApiData } from '@/hooks/useApiData';

interface Party {
  name: string;
  backers: string[];
  role: 'state_actor' | 'insurgent' | 'militia' | 'proxy';
}

interface Conflict {
  name: string;
  region: string;
  parties: Party[];
  weapons_supplied: string[];
  casualties_est: string;
  status: 'active' | 'escalating' | 'de_escalating' | 'frozen';
  start_year: number;
}

export default function ProxyWarsPage() {
  const { data: conflicts, loading, error, apiError, isDemoData } = useApiData<Conflict[]>('/api/proxy-wars', []);

  const activeCount = useMemo(() => 
    conflicts?.filter((c) => c.status === 'active' || c.status === 'escalating').length || 0
  , [conflicts]);

  const mostInvolved = useMemo(() => {
    if (!conflicts) return '-';
    const counts: Record<string, number> = {};
    conflicts.forEach((c) => 
      c.parties.forEach((p) => 
        p.backers.forEach((b) => counts[b] = (counts[b] || 0) + 1)
      )
    );
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, [conflicts]);

  return (
    <PageWrapper title="PROXY WAR NETWORK" subtitle="STATE-BACKED CONFLICTS & INDIRECT WARFARE TRACKING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-hostile animate-pulse font-mono py-4 px-4 uppercase text-xs">MONITORING_GEOPOLITICAL_FRICTION...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase text-xs">CONFLICT_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-canvas-card border border-hostile/20 rounded-sm p-6 text-center hover:border-hostile/40 transition-all">
            <div className="text-[11px] text-body-mid tracking-caption-mono-sm uppercase mb-2 font-mono">Active Conflicts</div>
            <div className="text-3xl font-normal text-hostile font-mono">{activeCount}</div>
          </div>
          <div className="bg-canvas-card border border-accent-sunset/20 rounded-sm p-6 text-center hover:border-white/25 transition-all">
            <div className="text-[11px] text-body-mid tracking-caption-mono-sm uppercase mb-2 font-mono">Most Involved Backer</div>
            <div className="text-3xl font-normal text-accent-sunset font-mono">{mostInvolved}</div>
          </div>
          <div className="bg-canvas-card border border-accent-twilight/20 rounded-sm p-6 text-center hover:border-accent-twilight/40 transition-all">
            <div className="text-[11px] text-body-mid tracking-caption-mono-sm uppercase mb-2 font-mono">Total Monitored</div>
            <div className="text-3xl font-normal text-accent-twilight font-mono">{conflicts?.length || 0}</div>
          </div>
        </div>

        <div className="bg-canvas border border-hairline rounded-sm overflow-hidden p-8">
           <ProxyWarMap conflicts={conflicts || []} />
        </div>

        <div className="p-6 bg-hostile/5 border border-hostile/20 rounded-sm">
          <h4 className="text-[11px] text-hostile font-normal uppercase tracking-caption-mono-sm mb-2 font-mono italic">Strategic Note on Indirect Warfare</h4>
          <p className="text-[11px] text-body-mid leading-relaxed font-mono italic">
            Proxy warfare involves the use of third parties by major powers to achieve strategic objectives without direct state-on-state confrontation. Monitoring focus is on weapon transfer volumes and "advisor" deployment density.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
