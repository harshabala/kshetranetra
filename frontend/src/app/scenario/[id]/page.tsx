'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import { fetchApi } from '@/lib/api';
import { Scenario } from '@/lib/types';
import { OrderOfBattle } from '@/components/OrderOfBattle';
import EventTimeline from '@/components/EventTimeline';

export default function ScenarioDetailPage() {
  const { id } = useParams();
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchApi<Scenario>(`/api/scenarios/${id}`)
        .then(data => {
          setScenario(data);
          setLoading(false);
        })
        .catch(() => {
          setScenario(null);
          setLoading(false);
        });
    }
  }, [id]);

  if (loading) return <PageWrapper title="LOADING..." subtitle="RETRIEVING OPERATIONAL DATA"><div className="animate-pulse text-ink">Accessing encrypted records...</div></PageWrapper>;
  if (!scenario) return <PageWrapper title="ERROR" subtitle="ACCESS DENIED"><div className="text-hostile">Scenario not found in central database.</div></PageWrapper>;

  const orbatData = scenario.world_state_snapshot ? {
    side: "Composite Forces",
    corps: scenario.world_state_snapshot.actors.map(actor => ({
      name: actor.country.name,
      commander: actor.role,
      divisions: actor.forces.map(force => ({
        name: force.equipment_name,
        type: force.category,
        strength: force.quality_score * 100,
        equipment: [force.equipment_name],
        status: 'combat_ready' as const
      }))
    }))
  } : null;

  return (
    <PageWrapper title="SCENARIO DETAILS" subtitle={scenario.prompt_text}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-canvas-soft/40 border border-hairline p-6">
              <h2 className="text-ink text-lg font-normal mb-4 uppercase tracking-caption-mono-sm border-l-2 border-accent-breeze pl-3">Timeline of Escalation</h2>
              <EventTimeline events={[]} currentStep={0} onStepSelect={() => {}} />
            </div>
            
            <div className="bg-canvas-soft/40 border border-hairline p-6">
              <h2 className="text-ink text-lg font-normal mb-4 uppercase tracking-caption-mono-sm border-l-2 border-accent-twilight pl-3">Order of Battle</h2>
              <div className="h-[600px] overflow-y-auto">
                 {orbatData ? <OrderOfBattle orbat={orbatData} /> : <div className="text-body-mid font-mono text-xs">No ORBAT data available for this scenario snapshot.</div>}
              </div>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="bg-accent-breeze/5 border border-accent-breeze/20 p-6">
               <div className="text-[10px] text-ink/60 uppercase mb-4">Strategic Assessment</div>
               <div className="space-y-4">
                  <div>
                    <div className="text-ink text-xs font-normal uppercase mb-1">Complexity</div>
                    <div className="h-1 bg-white/5 w-full">
                       <div className="h-full bg-accent-breeze" style={{ width: '85%' }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="text-ink text-xs font-normal uppercase mb-1">Volatality</div>
                    <div className="h-1 bg-white/5 w-full">
                       <div className="h-full bg-accent-sunset" style={{ width: '70%' }}></div>
                    </div>
                  </div>
               </div>
            </div>

            <div className="border border-hairline p-6 space-y-4">
               <h3 className="text-ink text-xs font-normal uppercase tracking-caption-mono-sm leading-none">Scenario Data</h3>
               <div className="grid grid-cols-2 gap-4 text-[10px] uppercase">
                  <div>
                    <div className="text-body-mid">Created</div>
                    <div className="text-ink">{new Date(scenario.created_at || '').toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="text-body-mid">Entities</div>
                    <div className="text-accent-twilight">{scenario.world_state_snapshot?.actors.length || 0}</div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
