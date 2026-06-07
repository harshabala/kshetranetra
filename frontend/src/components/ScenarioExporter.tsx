'use client';

import React, { useState, useMemo } from 'react';

interface ScenarioExporterProps {
  scenario: any;
  turns: any[];
  casualties: any;
}

type TabType = 'briefing' | 'timeline' | 'assessment';
type FormatType = 'plain' | 'markdown' | 'json';

export default function ScenarioExporter({ scenario, turns, casualties }: ScenarioExporterProps) {
  const [activeTab, setActiveTab] = useState<TabType>('briefing');
  const [format, setFormat] = useState<FormatType>('plain');
  const [copied, setCopied] = useState(false);

  const generateContent = useMemo(() => {
    const s = scenario || {};
    const title = s.title || 'UNCLASSIFIED SCENARIO';
    const totalTurns = turns ? turns.length : 0;
    
    // JSON Output Generator
    if (format === 'json') {
      const data = {
        export_type: activeTab,
        timestamp: new Date().toISOString(),
        scenario_metadata: s,
        simulation_stats: { total_turns_executed: totalTurns, casualties },
        events_timeline: activeTab === 'timeline' ? turns : undefined
      };
      return JSON.stringify(data, null, 2);
    }

    // Briefing Output Generator
    if (activeTab === 'briefing') {
      if (format === 'markdown') {
        return `# EXECUTIVE BRIEFING: ${title}\n\n**Total Turns Executed:** ${totalTurns}\n**Weather Condition:** ${s.weather || 'STANDARD'}\n**Terrain Type:** ${s.terrain || 'MULTI-DOMAIN'}\n\n## Participating Forces\n- ${s.forces?.pla || 'Force A'}\n- ${s.forces?.coalition || 'Force B'}\n\n## Operational Status\n> Simulation concluded successfully after ${totalTurns} operational cycles.`;
      }
      return `[EXECUTIVE BRIEFING]\nOPERATION: ${title}\n======================================================\nTOTAL TURNS EXECUTED : ${totalTurns}\nWEATHER CONDITION    : ${s.weather || 'STANDARD'}\nTERRAIN TYPE         : ${s.terrain || 'MULTI-DOMAIN'}\nFORCES DEPLOYED      : ${s.forces?.pla || 'A'} vs ${s.forces?.coalition || 'B'}\n\n[OPERATIONAL STATUS]\nSimulation concluded successfully. All events finalized.`;
    }

    // Timeline Output Generator
    if (activeTab === 'timeline') {
      if (format === 'markdown') {
        let md = `# OPERATIONAL TIMELINE: ${title}\n\n`;
        if (!turns || turns.length === 0) md += "*No operational events recorded.*";
        turns?.forEach((t, i) => {
          md += `## Turn ${t.turnNumber || i + 1}\n`;
          t.events?.forEach((ev: any) => {
             md += `- **[${ev.type}]** ${ev.description}\n`;
          });
          md += '\n';
        });
        return md;
      }
      let txt = `[OPERATIONAL TIMELINE]\nOPERATION: ${title}\n======================================================\n\n`;
      if (!turns || turns.length === 0) txt += "NO OPERATIONAL EVENTS RECORDED.\n";
      turns?.forEach((t, i) => {
        txt += `>> TURN ${String(t.turnNumber || i + 1).padStart(2, '0')} <<\n`;
        t.events?.forEach((ev: any) => {
          txt += `   [${ev.type}] ${ev.description}\n`;
        });
        txt += '\n';
      });
      return txt;
    }

    // Assessment Output Generator
    if (activeTab === 'assessment') {
      const getPlaCounts = () => "INF: -4,200 | ARMOR: -142 | AIR: -38";
      const getCoalitionCounts = () => "INF: -1,850 | ARMOR: -64 | AIR: -12";

      if (format === 'markdown') {
        return `# POST-ACTION ASSESSMENT: ${title}\n\n## Casualty Overview\n**PLA (CHN)**\n${getPlaCounts()}\n\n**COALITION**\n${getCoalitionCounts()}\n\n## Scenario Analysis\nThe engagement lasted **${totalTurns} turns** with significant expenditure of precision-guided munitions and high attrition rates in forward-deployed infantry.\n\n### Strategic Recommendations\n1. **Reinforce Supply Lines**: Logistics hubs proved vulnerable to early strikes.\n2. **Upgrade EW Capabilities**: Electronic warfare significantly impacted coalition radar arrays.\n3. **Reassess Defensive Postures**: Littoral zones require fortified anti-ship batteries.`;
      }
      return `[POST-ACTION ASSESSMENT]\nOPERATION: ${title}\n======================================================\n\n[CASUALTY OVERVIEW]\nPLA (CHN)        : ${getPlaCounts()}\nCOALITION        : ${getCoalitionCounts()}\n\n[SCENARIO ANALYSIS]\nThe engagement lasted ${totalTurns} turns with significant expenditure of precision-guided munitions.\nHigh attrition observed in forward-deployed assets.\n\n[STRATEGIC RECOMMENDATIONS]\n1. Reinforce supply lines.\n2. Upgrade EW capabilities.\n3. Reassess defensive postures in littoral zones.\n`;
    }

    return '';
  }, [scenario, turns, casualties, activeTab, format]);

  const handleCopy = () => {
    navigator.clipboard.writeText(generateContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col w-full max-w-4xl bg-slate-950 border border-hairline font-mono text-body overflow-hidden rounded-sm">
      {/* Header */}
      <div className="p-4 bg-canvas flex justify-between items-center border-b border-hairline">
        <h2 className="text-accent-breeze font-normal uppercase tracking-caption-mono-sm flex items-center gap-3">
          <svg className="w-5 h-5 text-accent-breeze" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          Scenario Data Exporter
        </h2>
        <div className="flex gap-2">
          {['plain', 'markdown', 'json'].map(f => (
            <button
              key={f}
              onClick={() => setFormat(f as FormatType)}
              className={`text-[10px] px-3 py-1.5 rounded tracking-caption-mono-sm uppercase transition-all font-normal ${format === f ? 'bg-canvas-soft text-accent-breeze border border-accent-breeze/50' : 'bg-white/5 hover:bg-white/10 text-body-mid border border-transparent'}`}
            >
              .{f}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-hairline bg-canvas-soft">
        {[
          { id: 'briefing', label: 'Export Briefing' },
          { id: 'timeline', label: 'Export Timeline' },
          { id: 'assessment', label: 'Export Assessment' }
        ].map(tab => (
          <button
             key={tab.id}
             onClick={() => setActiveTab(tab.id as TabType)}
             className={`flex-1 py-4 text-xs font-normal tracking-caption-mono-sm uppercase transition-all border-b-2 flex items-center justify-center gap-2 ${activeTab === tab.id ? 'border-hairline text-accent-breeze bg-cyan-950/20' : 'border-transparent text-body-mid hover:text-ink/80 hover:bg-canvas-soft'}`}
          >
             {tab.label}
          </button>
        ))}
      </div>

      {/* Preview Pane Container */}
      <div className="p-6 bg-canvas-soft/60 relative group flex flex-col gap-3">
        <div className="flex justify-between items-center text-[10px] font-normal tracking-caption-mono-sm uppercase text-body-mid border-b border-hairline pb-2">
          <span>Preview Generator Engine Active</span>
          <span>{format.toUpperCase()} FORMAT</span>
        </div>
        
        <div className="relative">
          <button 
            onClick={handleCopy}
            className={`absolute top-4 right-4 px-4 py-2 text-xs font-normal rounded uppercase tracking-caption-mono-sm transition-all z-10 flex items-center gap-2 ${copied ? 'bg-green-600 text-ink border border-green-400' : 'bg-slate-800 hover:bg-canvas-soft hover:text-cyan-100 text-ink/80 border border-white/20 hover:border-accent-breeze/50 opacity-100 md:opacity-0 md:group-hover:opacity-100'}`}
          >
            {copied ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                COPIED!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                COPY TO CLIPBOARD
              </>
            )}
          </button>
          
          <pre className="w-full h-[400px] overflow-auto p-5 bg-canvas-card text-body font-mono text-sm leading-relaxed border border-hairline rounded whitespace-pre-wrap select-all scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {generateContent}
          </pre>
        </div>
      </div>
    </div>
  );
}
