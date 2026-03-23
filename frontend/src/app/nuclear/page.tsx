'use client';

import React, { useEffect, useState } from 'react';
import NuclearDeterrence, { NuclearForce } from '@/components/NuclearDeterrence';

export default function NuclearPage() {
  const [forces, setForces] = useState<NuclearForce[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/nuclear');
        if (!res.ok) throw new Error('API not available');
        const data = await res.json();
        setForces(data);
      } catch (err) {
        // Fallback mock data
        setForces([
          {
            country_code: 'USA',
            estimated_warheads_total: 5100,
            estimated_deployed: 1770,
            no_first_use_policy: false,
            delivery_systems: { icbm: [{name: 'Minuteman III'}], slbm: [{name: 'Trident D5'}], strategic_bombers: [{name: 'B-52H'}] },
            nuclear_doctrine: 'Calculated ambiguity. Retains the right to use nuclear weapons first in extreme circumstances.'
          },
          {
            country_code: 'CHN',
            estimated_warheads_total: 500,
            no_first_use_policy: true,
            delivery_systems: { icbm: [{name: 'DF-41'}], slbm: [{name: 'JL-3'}], strategic_bombers: [{name: 'H-6N'}] },
            nuclear_doctrine: 'Strict No First Use policy. Maintains a minimum credible deterrent.'
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalWarheads = forces.reduce((acc, curr) => acc + curr.estimated_warheads_total, 0);
  const nfuCount = forces.filter(f => f.no_first_use_policy).length;

  return (
    <div className="p-8 max-w-7xl mx-auto font-mono text-gray-300">
      <h1 className="text-4xl font-bold mb-6 text-[#ff0040] tracking-widest uppercase">NUCLEAR DETERRENCE STATUS</h1>
      
      {/* Summary Stats */}
      <div className="flex gap-4 mb-8 bg-[#0a0a0a] border border-white/10 p-4 rounded-md">
        <div className="flex flex-col border-r border-white/10 pr-6">
          <span className="text-xs text-gray-500 uppercase">Est. Global Inventory</span>
          <span className="text-2xl font-bold text-white">{totalWarheads.toLocaleString()}</span>
        </div>
        <div className="flex flex-col pl-2">
          <span className="text-xs text-[#00ff41] uppercase">NFU Policy States</span>
          <span className="text-2xl font-bold text-[#00ff41]">{nfuCount} / {forces.length}</span>
        </div>
      </div>

      {loading ? (
        <div className="text-[#ff0040] animate-pulse">DECRYPTING STRATEGIC ASSET DATA...</div>
      ) : (
        <NuclearDeterrence forces={forces} />
      )}
    </div>
  );
}
