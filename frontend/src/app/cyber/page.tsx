'use client';

import React, { useEffect, useState } from 'react';
import CyberWarfare, { CyberCapability } from '@/components/CyberWarfare';

export default function CyberPage() {
  const [capabilities, setCapabilities] = useState<CyberCapability[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/cyber');
        if (!res.ok) throw new Error('API not available');
        const data = await res.json();
        setCapabilities(data);
      } catch (err) {
        // Fallback mock
        setCapabilities([
          {
            country_code: 'USA', tier: 1, cyber_command_name: 'USCYBERCOM',
            offensive: { apt_groups: [{name: 'Equation Group', aliases: [], targets: []}], capability_areas: [] },
            defensive: { cert_name: 'US-CERT', protection_level: 'Elite' },
            notable_incidents: []
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Tier distribution summary
  const tierDistribution = [1, 2, 3, 4].map(tier => ({
    tier,
    count: capabilities.filter(c => c.tier === tier).length
  }));

  return (
    <div className="p-8 max-w-7xl mx-auto font-mono text-gray-300">
      <h1 className="text-4xl font-bold mb-6 text-[#00ff41] tracking-widest uppercase shadow-[#00ff41]">CYBER WARFARE CAPABILITIES</h1>
      
      <div className="flex gap-4 mb-8 bg-[#0a0a0a] border border-white/10 p-4 rounded-md">
        {tierDistribution.map(({ tier, count }) => (
          <div key={tier} className="flex flex-col border-r border-white/10 pr-6 pl-2 last:border-0">
            <span className="text-xs text-gray-500 uppercase">TIER {tier}</span>
            <span className={`text-2xl font-bold ${tier === 1 ? 'text-[#ffbf00]' : 'text-white'}`}>{count}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="text-[#00ff41] animate-pulse">BYPASSING FIREWALLS...</div>
      ) : (
        <CyberWarfare capabilities={capabilities} />
      )}
    </div>
  );
}
