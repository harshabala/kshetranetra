'use client';

import React, { useState, useMemo } from 'react';
import { FilterSelect } from '@/components/ui';

interface ArmsDeal {
  id: string;
  seller: string;
  buyer: string;
  items: string[];
  value_usd_millions: number;
  year: number;
  status: 'completed' | 'in_progress' | 'cancelled' | 'negotiating';
  strategic_impact: string;
}

interface ArmsDealTrackerProps {
  deals: ArmsDeal[];
}

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', CHN: '🇨🇳', RUS: '🇷🇺', IND: '🇮🇳', GBR: '🇬🇧', FRA: '🇫🇷',
  JPN: '🇯🇵', KOR: '🇰🇷', ISR: '🇮🇱', TUR: '🇹🇷', IRN: '🇮🇷', PAK: '🇵🇰',
  SAU: '🇸🇦', TWN: '🇹🇼', DEU: '🇩🇪', UKR: '🇺🇦', POL: '🇵🇱', AUS: '🇦🇺',
  EGY: '🇪🇬', NOR: '🇳🇴', GRC: '🇬🇷', THA: '🇹🇭', IDN: '🇮🇩', BRA: '🇧🇷',
  QAT: '🇶🇦', AZE: '🇦🇿', PHL: '🇵🇭', NGA: '🇳🇬', SWE: '🇸🇪',
};

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  completed: { color: '#00ff41', label: 'COMPLETED' },
  in_progress: { color: '#ffbf00', label: 'IN PROGRESS' },
  cancelled: { color: '#ff0040', label: 'CANCELLED' },
  negotiating: { color: '#00e5ff', label: 'NEGOTIATING' },
};

export default function ArmsDealTracker({ deals }: ArmsDealTrackerProps) {
  const [filterSeller, setFilterSeller] = useState('');
  const [filterBuyer, setFilterBuyer] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterYearMin, setFilterYearMin] = useState('');
  const [filterYearMax, setFilterYearMax] = useState('');
  const [sortBy, setSortBy] = useState<'value' | 'year' | 'status'>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sellers = useMemo(() => Array.from(new Set(deals.map((d) => d.seller))).sort(), [deals]);
  const buyers = useMemo(() => Array.from(new Set(deals.map((d) => d.buyer))).sort(), [deals]);

  const filtered = useMemo(() => {
    let result = [...deals];
    if (filterSeller) result = result.filter((d) => d.seller === filterSeller);
    if (filterBuyer) result = result.filter((d) => d.buyer === filterBuyer);
    if (filterStatus) result = result.filter((d) => d.status === filterStatus);
    if (filterYearMin) result = result.filter((d) => d.year >= Number(filterYearMin));
    if (filterYearMax) result = result.filter((d) => d.year <= Number(filterYearMax));

    result.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'value') cmp = a.value_usd_millions - b.value_usd_millions;
      else if (sortBy === 'year') cmp = a.year - b.year;
      else cmp = a.status.localeCompare(b.status);
      return sortDir === 'desc' ? -cmp : cmp;
    });
    return result;
  }, [deals, filterSeller, filterBuyer, filterStatus, filterYearMin, filterYearMax, sortBy, sortDir]);

  const totalValue = useMemo(() => filtered.reduce((s, d) => s + d.value_usd_millions, 0), [filtered]);
  const topSeller = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((d) => { counts[d.seller] = (counts[d.seller] || 0) + d.value_usd_millions; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, [filtered]);
  const topBuyer = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((d) => { counts[d.buyer] = (counts[d.buyer] || 0) + d.value_usd_millions; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, [filtered]);

  const toggleSort = (by: 'value' | 'year' | 'status') => {
    if (sortBy === by) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(by); setSortDir('desc'); }
  };

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'TOTAL VALUE', value: `$${(totalValue / 1000).toFixed(1)}B`, color: '#00ff41' },
          { label: 'TOP SELLER', value: topSeller, color: '#ffbf00' },
          { label: 'TOP BUYER', value: topBuyer, color: '#00e5ff' },
          { label: 'DEALS SHOWN', value: `${filtered.length}`, color: '#aa66ff' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#191919', borderRadius: 6, padding: 12, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        <FilterSelect label="Filter arms deals by seller" value={filterSeller} onChange={(e) => setFilterSeller(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Sellers</option>
          {sellers.map((s) => <option key={s} value={s}>{FLAG_EMOJIS[s] || ''} {s}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter arms deals by buyer" value={filterBuyer} onChange={(e) => setFilterBuyer(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Buyers</option>
          {buyers.map((b) => <option key={b} value={b}>{FLAG_EMOJIS[b] || ''} {b}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter arms deals by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
          <option value="cancelled">Cancelled</option>
          <option value="negotiating">Negotiating</option>
        </FilterSelect>
        <input aria-label="Minimum year" type="number" placeholder="Year Min" value={filterYearMin} onChange={(e) => setFilterYearMin(e.target.value)}
          className="w-20 rounded-sm border border-accent-breeze/25 bg-canvas-card px-2 py-1.5 font-mono text-[11px] text-accent-breeze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" />
        <input aria-label="Maximum year" type="number" placeholder="Year Max" value={filterYearMax} onChange={(e) => setFilterYearMax(e.target.value)}
          className="w-20 rounded-sm border border-accent-breeze/25 bg-canvas-card px-2 py-1.5 font-mono text-[11px] text-accent-breeze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" />
      </div>

      {/* Sort buttons */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['value', 'year', 'status'] as const).map((s) => (
          <button key={s} onClick={() => toggleSort(s)}
            style={{
              background: sortBy === s ? '#00ff4122' : '#191919',
              color: sortBy === s ? '#00ff41' : '#7d8187',
              border: `1px solid ${sortBy === s ? '#00ff4155' : '#212327'}`,
              borderRadius: 4, padding: '4px 12px', fontSize: 11, fontFamily: 'monospace', cursor: 'pointer', letterSpacing: 1,
            }}
          >
            {s.toUpperCase()} {sortBy === s ? (sortDir === 'desc' ? '▼' : '▲') : ''}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        {filtered.map((deal) => {
          const sc = STATUS_CONFIG[deal.status];
          const expanded = expandedId === deal.id;
          return (
            <div key={deal.id}
              role="button"
              tabIndex={0}
              aria-expanded={expanded}
              aria-label={`Toggle details for ${deal.seller} to ${deal.buyer} arms deal`}
              onClick={() => setExpandedId(expanded ? null : deal.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedId(expanded ? null : deal.id);
                }
              }}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              style={{
                background: expanded ? '#191919' : 'transparent',
                border: '1px solid #ffffff08',
                borderRadius: 6,
                padding: '12px 16px',
                marginBottom: 4,
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 16 }}>{FLAG_EMOJIS[deal.seller] || deal.seller}</span>
                <span style={{ color: '#7d8187', fontSize: 14 }}>→</span>
                <span style={{ fontSize: 16 }}>{FLAG_EMOJIS[deal.buyer] || deal.buyer}</span>
                <div style={{ display: 'flex', gap: 4, flex: 1, flexWrap: 'wrap' }}>
                  {deal.items.map((item) => (
                    <span key={item} style={{ background: '#ffffff08', color: '#ccc', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>
                      {item}
                    </span>
                  ))}
                </div>
                <span style={{ color: '#00ff41', fontSize: 13, fontWeight: 'bold', minWidth: 70, textAlign: 'right' }}>
                  ${deal.value_usd_millions >= 1000 ? `${(deal.value_usd_millions / 1000).toFixed(1)}B` : `${deal.value_usd_millions}M`}
                </span>
                <span style={{ color: '#7d8187', fontSize: 11 }}>{deal.year}</span>
                <span style={{ background: sc.color + '22', color: sc.color, padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold', letterSpacing: 1 }}>
                  {sc.label}
                </span>
              </div>
              {expanded && (
                <div style={{ marginTop: 12, padding: '12px', background: '#0a0a0a', borderRadius: 4, borderLeft: `3px solid ${sc.color}` }}>
                  <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>STRATEGIC IMPACT</div>
                  <div style={{ color: '#dadbdf', fontSize: 12, lineHeight: 1.6 }}>{deal.strategic_impact}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
