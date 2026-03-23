'use client';

import React, { useEffect, useState } from 'react';
import DoctrineViewer, { Doctrine } from '@/components/DoctrineViewer';

export default function DoctrinesPage() {
  const [doctrines, setDoctrines] = useState<Doctrine[]>([]);
  const [domain, setDomain] = useState<'land' | 'naval' | 'air'>('land');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/doctrines/${domain}`);
        if (!res.ok) throw new Error('API not available');
        const data = await res.json();
        setDoctrines(data);
      } catch (err) {
        // Fallback mock data
        setDoctrines([
          {
            country_code: 'MOCK',
            doctrine_name: `MOCK ${domain.toUpperCase()} DOCTRINE`,
            description: 'API not wired up. Using placeholder data.',
            key_principles: ['Placeholder 1', 'Placeholder 2'],
            strengths: ['Strength A'],
            weaknesses: ['Weakness B'],
            notable_operations: []
          }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [domain]);

  return (
    <div className="p-8 max-w-7xl mx-auto font-mono text-gray-300">
      <h1 className="text-4xl font-bold mb-6 text-[#ffbf00] tracking-widest uppercase">MILITARY DOCTRINES</h1>
      
      {/* Three tabs at top */}
      <div className="flex gap-4 mb-8">
        {(['land', 'naval', 'air'] as const).map(d => (
          <button
            key={d}
            onClick={() => setDomain(d)}
            className={`px-6 py-2 border rounded uppercase tracking-widest font-bold transition-colors ${
              domain === d 
                ? 'bg-[#ffbf00]/20 border-[#ffbf00] text-[#ffbf00]' 
                : 'bg-transparent border-gray-700 text-gray-500 hover:border-gray-500'
            }`}
          >
            {d} DOMAIN
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-[#ffbf00] animate-pulse">DOWNLOADING DOCTRINAL MANUALS...</div>
      ) : (
        <DoctrineViewer doctrines={doctrines} />
      )}
    </div>
  );
}
