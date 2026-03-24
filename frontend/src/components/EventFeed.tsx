'use client'

import React, { useState, useMemo } from 'react';

interface GeoEvent {
  id: string; date: string; title: string;
  category: 'conflict' | 'diplomacy' | 'military_exercise' | 'arms_deal' | 'sanctions' | 'nuclear' | 'cyber_attack' | 'territorial_dispute' | 'humanitarian' | 'technology';
  region: string; countries_involved: string[]; summary: string;
  impact_assessment: { military: string; diplomatic: string; economic: string };
  severity: number; sources: string[]; related_flashpoints: string[];
}

interface Props { events: GeoEvent[]; }

const CAT_ICONS: Record<string, string> = {
  conflict: '⚔️', diplomacy: '🤝', military_exercise: '🎯', arms_deal: '🛡️',
  sanctions: '🚫', nuclear: '☢️', cyber_attack: '💻', territorial_dispute: '🗺️',
  humanitarian: '🏥', technology: '🔬'
};

const CAT_COLORS: Record<string, string> = {
  conflict: '#ef4444', diplomacy: '#3b82f6', military_exercise: '#a855f7', arms_deal: '#f59e0b',
  sanctions: '#f97316', nuclear: '#dc2626', cyber_attack: '#06b6d4', territorial_dispute: '#8b5cf6',
  humanitarian: '#22c55e', technology: '#6366f1'
};

const FLAGS: Record<string, string> = {
  USA:'🇺🇸',CHN:'🇨🇳',RUS:'🇷🇺',IND:'🇮🇳',PAK:'🇵🇰',ISR:'🇮🇱',GBR:'🇬🇧',FRA:'🇫🇷',JPN:'🇯🇵',
  KOR:'🇰🇷',UKR:'🇺🇦',IRN:'🇮🇷',TUR:'🇹🇷',TWN:'🇹🇼',PRK:'🇰🇵',SYR:'🇸🇾',LBN:'🇱🇧',JOR:'🇯🇴',
  YEM:'🇾🇪',SDN:'🇸🇩',NER:'🇳🇪',MLI:'🇲🇱',BFA:'🇧🇫',ARM:'🇦🇲',AZE:'🇦🇿',PHL:'🇵🇭',
  AUS:'🇦🇺',NOR:'🇳🇴',CAN:'🇨🇦',FIN:'🇫🇮',SWE:'🇸🇪',DNK:'🇩🇰',BRA:'🇧🇷',ZAF:'🇿🇦',
  EGY:'🇪🇬',ETH:'🇪🇹',ARE:'🇦🇪',SAU:'🇸🇦',AFG:'🇦🇫',TCD:'🇹🇩',EU:'🇪🇺',NATO:'NATO',
  DEU:'🇩🇪',IRQ:'🇮🇶'
};

type SortBy = 'newest' | 'severity' | 'region';

const ALL_CATEGORIES = ['conflict','diplomacy','military_exercise','arms_deal','sanctions','nuclear','cyber_attack','territorial_dispute','humanitarian','technology'] as const;

export const EventFeed: React.FC<Props> = ({ events }) => {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [impactTab, setImpactTab] = useState<'military'|'diplomatic'|'economic'>('military');
  const [catFilter, setCatFilter] = useState<Set<string>>(new Set(ALL_CATEGORIES));
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [severityMin, setSeverityMin] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>('newest');

  const regions = useMemo(() => ['ALL', ...Array.from(new Set(events.map(e => e.region)))], [events]);

  const filtered = useMemo(() => {
    let f = events.filter(e => catFilter.has(e.category) && e.severity >= severityMin && (regionFilter === 'ALL' || e.region === regionFilter));
    if (sortBy === 'newest') f.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    else if (sortBy === 'severity') f.sort((a, b) => b.severity - a.severity);
    else f.sort((a, b) => a.region.localeCompare(b.region));
    return f;
  }, [events, catFilter, severityMin, regionFilter, sortBy]);

  const catCounts = useMemo(() => {
    const c: Record<string, number> = {};
    events.forEach(e => { c[e.category] = (c[e.category] || 0) + 1; });
    return c;
  }, [events]);
  const maxCatCount = Math.max(...Object.values(catCounts), 1);

  const toggleCat = (cat: string) => {
    const next = new Set(catFilter);
    next.has(cat) ? next.delete(cat) : next.add(cat);
    setCatFilter(next);
  };

  return (
    <div className="flex h-full gap-4 font-mono text-slate-300">
      {/* Filter Sidebar */}
      <div className="w-52 shrink-0 space-y-4 bg-[#0A0A0F] border border-slate-800 rounded-lg p-3 overflow-y-auto">
        <div>
          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-2">Category</span>
          {ALL_CATEGORIES.map(cat => (
            <label key={cat} className="flex items-center gap-1.5 mb-1 cursor-pointer text-[9px]">
              <input type="checkbox" checked={catFilter.has(cat)} onChange={() => toggleCat(cat)} className="accent-cyan-500 w-3 h-3" />
              <span>{CAT_ICONS[cat]}</span>
              <span className="text-slate-400 capitalize">{cat.replace(/_/g, ' ')}</span>
              <span className="ml-auto text-slate-700">{catCounts[cat] || 0}</span>
            </label>
          ))}
        </div>
        <div>
          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Region</span>
          <select value={regionFilter} onChange={e => setRegionFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-[9px] text-white px-2 py-1 rounded">
            {regions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Min Severity: {severityMin}</span>
          <input type="range" min={1} max={10} value={severityMin} onChange={e => setSeverityMin(+e.target.value)}
            className="w-full accent-cyan-500 h-1" />
        </div>
        <div>
          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Sort By</span>
          {(['newest','severity','region'] as SortBy[]).map(s => (
            <button key={s} onClick={() => setSortBy(s)}
              className={`block w-full text-left text-[9px] px-2 py-1 rounded mb-0.5 ${sortBy === s ? 'bg-cyan-900/30 text-cyan-400' : 'text-slate-600 hover:text-white'}`}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        {/* Mini bar chart */}
        <div>
          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-2">Distribution</span>
          {ALL_CATEGORIES.map(cat => (
            <div key={cat} className="flex items-center gap-1 mb-1">
              <span className="text-[7px] w-16 truncate text-slate-600 capitalize">{cat.replace(/_/g,' ')}</span>
              <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${((catCounts[cat] || 0) / maxCatCount) * 100}%`, backgroundColor: CAT_COLORS[cat] }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Event Feed */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        <div className="text-[9px] text-slate-600 mb-2">{filtered.length} events</div>
        {filtered.map(evt => {
          const isBreaking = evt.severity >= 9;
          const isExpanded = expanded === evt.id;
          return (
            <div key={evt.id} onClick={() => { setExpanded(isExpanded ? null : evt.id); setImpactTab('military'); }}
              className={`p-3 bg-[#0A0A0F] border rounded-lg cursor-pointer transition-all hover:border-slate-600 ${isBreaking ? 'border-red-800/60' : 'border-slate-800/60'}`}>
              <div className="flex items-start gap-3">
                <div className="text-center shrink-0">
                  <span className="text-[8px] text-slate-600 block">{new Date(evt.date).toLocaleDateString('en-US', { month: 'short' })}</span>
                  <span className="text-sm font-black text-white">{new Date(evt.date).getDate()}</span>
                  <span className="text-[8px] text-slate-700 block">{new Date(evt.date).getFullYear()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm">{CAT_ICONS[evt.category]}</span>
                    {isBreaking && (
                      <span className="text-[7px] font-black text-red-400 bg-red-950/30 border border-red-800 px-1.5 py-0.5 rounded animate-pulse">BREAKING</span>
                    )}
                    <span className="text-[7px] text-slate-600 uppercase">{evt.region}</span>
                  </div>
                  <h4 className="text-[11px] font-black text-white leading-tight mb-1">{evt.title}</h4>
                  <p className={`text-[9px] text-slate-500 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>{evt.summary}</p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {evt.countries_involved.slice(0, 6).map(c => (
                      <span key={c} className="text-[8px] bg-slate-900 px-1 py-0.5 rounded">{FLAGS[c] || c} {c}</span>
                    ))}
                    {evt.countries_involved.length > 6 && <span className="text-[7px] text-slate-700">+{evt.countries_involved.length - 6}</span>}
                  </div>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <div className="flex gap-[1px]">
                    {Array.from({ length: 10 }, (_, i) => (
                      <div key={i} className={`w-1.5 h-3 rounded-sm ${i < evt.severity ? (evt.severity >= 9 ? 'bg-red-500' : evt.severity >= 7 ? 'bg-orange-500' : evt.severity >= 4 ? 'bg-yellow-500' : 'bg-green-500') : 'bg-slate-900'}`} />
                    ))}
                  </div>
                  <span className="text-[8px] text-slate-700">{evt.severity}/10</span>
                </div>
              </div>
              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-slate-800/50">
                  <div className="flex gap-1 mb-2">
                    {(['military','diplomatic','economic'] as const).map(tab => (
                      <button key={tab} onClick={e => { e.stopPropagation(); setImpactTab(tab); }}
                        className={`px-2 py-1 text-[8px] font-black uppercase rounded ${impactTab === tab ? 'bg-cyan-900/30 text-cyan-400 border border-cyan-800' : 'text-slate-600 border border-slate-800'}`}>
                        {tab}
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-slate-400 leading-relaxed">{evt.impact_assessment[impactTab]}</p>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {evt.related_flashpoints.map(fp => (
                      <span key={fp} className="text-[7px] text-amber-600 bg-amber-950/20 border border-amber-900/30 px-1.5 py-0.5 rounded">{fp}</span>
                    ))}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {evt.sources.map(s => (
                      <span key={s} className="text-[7px] text-slate-700">[{s}]</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
