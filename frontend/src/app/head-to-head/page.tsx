'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import HeadToHead, { Matchup } from '@/components/HeadToHead';
import { useApiData } from '@/hooks/useApiData';

export default function HeadToHeadPage() {
  const { data: rawMatchups, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/head-to-head', []);

  // Map backend JSON structures to component expectations
  const formattedMatchups: Matchup[] = useMemo(() => {
    if (!rawMatchups) return [];
    return rawMatchups.map(item => ({
      matchup_title: item.matchup_name,
      equipment_a: {
        name: item.system_a.name,
        country: item.system_a.country,
        specs: {
          weight: item.system_a.key_specs.displacement_tons ? `${item.system_a.key_specs.displacement_tons}t` : 
                  item.system_a.key_specs.weight_tons ? `${item.system_a.key_specs.weight_tons}t` : undefined,
          speed: item.system_a.key_specs.max_speed_mach ? `Mach ${item.system_a.key_specs.max_speed_mach}` : 
                 item.system_a.key_specs.speed_mach ? `Mach ${item.system_a.key_specs.speed_mach}` : undefined,
          range: item.system_a.key_specs.combat_radius_km ? `${item.system_a.key_specs.combat_radius_km}km` : 
                 item.system_a.key_specs.max_range_km ? `${item.system_a.key_specs.max_range_km}km` : undefined,
          armament: item.system_a.key_specs.primary_weapons ? item.system_a.key_specs.primary_weapons.join(', ') : 
                    item.system_a.key_specs.main_gun ? item.system_a.key_specs.main_gun : undefined
        }
      },
      equipment_b: {
        name: item.system_b.name,
        country: item.system_b.country,
        specs: {
          weight: item.system_b.key_specs.displacement_tons ? `${item.system_b.key_specs.displacement_tons}t` : 
                  item.system_b.key_specs.weight_tons ? `${item.system_b.key_specs.weight_tons}t` : undefined,
          speed: item.system_b.key_specs.max_speed_mach ? `Mach ${item.system_b.key_specs.max_speed_mach}` : 
                 item.system_b.key_specs.speed_mach ? `Mach ${item.system_b.key_specs.speed_mach}` : undefined,
          range: item.system_b.key_specs.combat_radius_km ? `${item.system_b.key_specs.combat_radius_km}km` : 
                 item.system_b.key_specs.max_range_km ? `${item.system_b.key_specs.max_range_km}km` : undefined,
          armament: item.system_b.key_specs.primary_weapons ? item.system_b.key_specs.primary_weapons.join(', ') : 
                    item.system_b.key_specs.main_gun ? item.system_b.key_specs.main_gun : undefined
        }
      },
      comparison_analysis: item.tactical_analysis,
      verdict: {
        firepower: 'tie',
        protection: 'tie',
        mobility: 'tie',
        sensors: 'a',
        cost_effectiveness: 'b'
      }
    }));
  }, [rawMatchups]);

  return (
    <PageWrapper title="EQUIPMENT HEAD-TO-HEAD" subtitle="TECHNICAL SPECIFICATIONS & PERFORMANCE ANALYTICS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4 px-4 uppercase">DECRYPTING_MATCHUP_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase">INTEL_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {!loading && !error && formattedMatchups.length > 0 && (
          <HeadToHead matchups={formattedMatchups} />
        )}
      </div>
    </PageWrapper>
  );
}
