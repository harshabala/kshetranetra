'use client';

import { useState, useEffect } from "react";
import Image from "next/image";

interface CountryInventory {
  country: {
    name: string;
    iso_code: string;
    region: string;
    flag: string;
  };
  defense_budget_usd: number;
  total_personnel: number;
  personnel_by_branch: Record<string, number>;
  equipment_by_branch: {
    army: any[];
    navy: any[];
    air_force: any[];
  };
}

export default function CountryProfileCard({ isoCode, role }: { isoCode: string; role: string }) {
  const [data, setData] = useState<CountryInventory | null>(null);

  useEffect(() => {
    fetch(`/api/inventory/${isoCode}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch(console.error);
  }, [isoCode]);

  if (!data) {
    return (
      <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-6 text-center animate-pulse">
        <div className="h-6 w-1/3 bg-white/10 rounded mx-auto mb-4"></div>
        <div className="h-4 w-1/2 bg-white/10 rounded mx-auto"></div>
      </div>
    );
  }

  const { country, defense_budget_usd, total_personnel, equipment_by_branch } = data;
  
  const armyCount = equipment_by_branch.army.reduce((sum, eq) => sum + eq.quantity, 0);
  const navyCount = equipment_by_branch.navy.reduce((sum, eq) => sum + eq.quantity, 0);
  const airCount = equipment_by_branch.air_force.reduce((sum, eq) => sum + eq.quantity, 0);
  const totalEq = armyCount + navyCount + airCount;

  // Find top 3 systems overall
  const allSystems = [
    ...equipment_by_branch.army,
    ...equipment_by_branch.navy,
    ...equipment_by_branch.air_force,
  ].sort((a, b) => b.quantity - a.quantity).slice(0, 3);

  const budgetB = Math.round((defense_budget_usd || 0) / 1_000_000_000);
  const persM = (total_personnel / 1_000_000).toFixed(1);

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-kn-friendly/20 bg-[#14151a] p-5 font-mono">
      {/* Background glow based on role */}
      <div className={`absolute -right-20 -top-20 h-40 w-40 rounded-full blur-[80px] ${role === 'aggressor' ? 'bg-kn-hostile/20' : 'bg-kn-friendly/20'}`} />

      {/* Header */}
      <div className="flex items-start justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-14 overflow-hidden rounded border border-white/10 shadow-sm">
            {country.flag ? (
              <Image src={country.flag} alt={`${country.name} flag`} fill className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gray-800 text-xs">Flag</div>
            )}
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight text-white">{country.name}</h3>
            <div className="mt-1 flex items-center gap-2">
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] tracking-widest text-gray-300">
                {country.iso_code}
              </span>
              <span className="text-[10px] tracking-widest text-gray-500 uppercase">{country.region}</span>
            </div>
          </div>
        </div>
        <div className={`rounded border px-2 py-1 text-[10px] tracking-widest uppercase ${role === 'aggressor' ? 'border-kn-hostile/40 text-kn-hostile bg-kn-hostile/10' : 'border-kn-info/40 text-kn-info bg-kn-info/10'}`}>
          {role}
        </div>
      </div>

      {/* Stats row */}
      <div className="mt-6 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-3 text-center relative z-10">
        <div>
          <p className="text-[10px] tracking-widest text-gray-500">DEFENSE</p>
          <p className="mt-1 text-sm text-gray-200">${budgetB}B</p>
        </div>
        <div>
          <p className="text-[10px] tracking-widest text-gray-500">ACTIVE</p>
          <p className="mt-1 text-sm text-gray-200">{persM}M</p>
        </div>
        <div>
          <p className="text-[10px] tracking-widest text-gray-500">SYSTEMS</p>
          <p className="mt-1 text-sm text-gray-200">{totalEq.toLocaleString()}</p>
        </div>
      </div>

      {/* Branch Breakdown Bar */}
      <div className="mt-5 relative z-10">
        <p className="mb-2 text-[10px] tracking-widest text-gray-500">FORCE DISTRIBUTION</p>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-black/40">
          <div className="bg-[#4ade80]" style={{ width: `${(armyCount / Math.max(1, totalEq)) * 100}%` }} title="Army" />
          <div className="bg-[#60a5fa]" style={{ width: `${(navyCount / Math.max(1, totalEq)) * 100}%` }} title="Navy" />
          <div className="bg-[#94a3b8]" style={{ width: `${(airCount / Math.max(1, totalEq)) * 100}%` }} title="Air Force" />
        </div>
        <div className="mt-2 flex justify-between text-[9px] text-gray-500">
          <span>ARMY {Math.round((armyCount / Math.max(1, totalEq)) * 100)}%</span>
          <span>NAVY {Math.round((navyCount / Math.max(1, totalEq)) * 100)}%</span>
          <span>AIR {Math.round((airCount / Math.max(1, totalEq)) * 100)}%</span>
        </div>
      </div>

      {/* Top Systems */}
      <div className="mt-5 relative z-10">
        <p className="mb-3 text-[10px] tracking-widest text-gray-500">KEY CAPABILITIES</p>
        <div className="space-y-2">
          {allSystems.map((sys, i) => (
            <div key={i} className="flex items-center justify-between rounded border border-white/5 bg-white/[0.02] px-3 py-2">
              <span className="text-xs text-gray-300">{sys.item_name || sys.name}</span>
              <span className="text-[10px] text-gray-500 bg-black/30 px-1.5 py-0.5 rounded">{sys.quantity} units</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
