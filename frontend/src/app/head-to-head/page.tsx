'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import HeadToHead, { Matchup } from '@/components/HeadToHead';

export default function HeadToHeadPage() {
  const [matchups, setMatchups] = useState<Matchup[]>([]);
  const [loading, setLoading] = useState(true);

  // Category filter state
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/head-to-head');
        if (!res.ok) throw new Error('API not available');
        const data = await res.json();
        setMatchups(data);
      } catch (err) {
        // Fallback mock
        setMatchups([
          {
            matchup_title: '5th Gen Air Superiority (MOCK)',
            equipment_a: { name: 'F-22 Raptor', country: 'USA', specs: { weight: '19.7t', speed: 'Mach 2.25', range: '2,960 km' } },
            equipment_b: { name: 'Su-57 Felon', country: 'RUS', specs: { weight: '18t', speed: 'Mach 2.0', range: '3,500 km' } },
            comparison_analysis: 'API pending. Using mock tactical data.',
            verdict: { firepower: 'tie', protection: 'tie', mobility: 'a', sensors: 'a', cost_effectiveness: 'b' }
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // In a real app, matchups would have a category field. We will mock the filter logic here.
  // We'll just let the categories exist in the UI for now.
  const categories = ['ALL', 'AIRCRAFT', 'ARMOR', 'NAVAL', 'MISSILES', 'DEFENSE SYSTEMS'];

  const filteredMatchups = matchups.filter(m => {
    if (categoryFilter === 'ALL') return true;
    // Basic mock filtering based on keywords in title
    const searchStr = m.matchup_title.toUpperCase();
    if (categoryFilter === 'AIRCRAFT' && (searchStr.includes('FIGHTER') || searchStr.includes('BOMBER') || searchStr.includes('AIR'))) return true;
    if (categoryFilter === 'ARMOR' && (searchStr.includes('TANK') || searchStr.includes('MBT'))) return true;
    if (categoryFilter === 'NAVAL' && (searchStr.includes('DESTROYER') || searchStr.includes('SUBMARINE') || searchStr.includes('CARRIER'))) return true;
    if (categoryFilter === 'MISSILES' && searchStr.includes('MISSILE')) return true;
    if (categoryFilter === 'DEFENSE SYSTEMS' && (searchStr.includes('SAM') || searchStr.includes('DEFENSE'))) return true;
    // If we can't map it tightly by string, and it's not ALL, just show ALL for now to avoid empty screens if metadata is missing.
    return true; 
  });

  return (
    <PageWrapper title="EQUIPMENT HEAD-TO-HEAD" subtitle="TECHNICAL SPECIFICATIONS & PERFORMANCE ANALYTICS">
      <div className="max-w-7xl mx-auto space-y-8">
      
      {/* Category Filter */}
      <div className="flex flex-wrap gap-4 mb-8">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-2 border rounded text-xs tracking-widest transition-colors ${
              categoryFilter === cat 
                ? 'bg-white/20 border-white text-white font-bold' 
                : 'bg-transparent border-gray-700 text-gray-500 hover:border-gray-500'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-white animate-pulse">LOADING TECHNICAL SPECIFICATIONS...</div>
      ) : (
        <HeadToHead matchups={filteredMatchups} />
      )}
      </div>
    </PageWrapper>
  );
}
