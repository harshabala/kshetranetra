'use client';

import React, { useState, useMemo } from 'react';
import { PanelCloseButton } from '@/components/ui';

interface Alliance {
  name: string;
  member_countries: string[];
  combined_budget: number;
  combined_personnel: number;
  mutual_defense: boolean;
  formed_year: number;
}

interface Props {
  alliances: Alliance[];
}

const AllianceNetwork: React.FC<Props> = ({ alliances }) => {
  const [selectedAlliance, setSelectedAlliance] = useState<Alliance | null>(null);

  // Simple layout logic for SVG network
  const nodes = useMemo(() => {
    const allianceNodes = alliances.map((a, i) => {
      const angle = (i / alliances.length) * 2 * Math.PI;
      const r = 180;
      return {
        id: a.name,
        x: 400 + r * Math.cos(angle),
        y: 250 + r * Math.sin(angle),
        type: 'alliance',
        data: a
      };
    });

    const countries = Array.from(new Set(alliances.flatMap(a => a.member_countries)));
    const countryNodes = countries.map((c, i) => {
      const angle = (i / countries.length) * 2 * Math.PI;
      const r = 260; // Outer ring for countries
      return {
        id: c,
        x: 400 + r * Math.cos(angle),
        y: 250 + r * Math.sin(angle),
        type: 'country',
        data: c
      };
    });

    return [...allianceNodes, ...countryNodes];
  }, [alliances]);

  const links = useMemo(() => {
    const list: any[] = [];
    alliances.forEach(a => {
      a.member_countries.forEach(c => {
        const source = nodes.find(n => n.id === a.name);
        const target = nodes.find(n => n.id === c);
        if (source && target) {
          list.push({ source, target, alliance: a });
        }
      });
    });
    return list;
  }, [alliances, nodes]);

  return (
    <div className="space-y-6 font-mono">
      <div className="relative border border-hairline/20 bg-canvas overflow-hidden">
        <svg viewBox="0 0 800 500" className="w-full h-auto">
          {/* Defs for gradients/shadows */}
          <defs>
            <radialGradient id="nodeGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#00ff41" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0a0a0a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Links */}
          {links.map((link, i) => (
            <line
              key={i}
              x1={link.source.x}
              y1={link.source.y}
              x2={link.target.x}
              y2={link.target.y}
              stroke={link.alliance.mutual_defense ? "#00ff41" : "#ffffff"}
              strokeWidth={selectedAlliance?.name === link.alliance.name ? 1.5 : 0.4}
              strokeOpacity={selectedAlliance ? (selectedAlliance.name === link.alliance.name ? 0.8 : 0.1) : 0.3}
              className="transition-all duration-300"
            />
          ))}

          {/* Nodes */}
          {nodes.map(node => (
            <g 
              key={node.id} 
              className="cursor-pointer group"
              onClick={() => node.type === 'alliance' ? setSelectedAlliance(node.data as Alliance) : null}
            >
              {node.type === 'alliance' && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={(node.data as Alliance).combined_budget / 50}
                  fill="url(#nodeGrad)"
                  className="animate-pulse"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.type === 'alliance' ? 6 : 3}
                fill={node.type === 'alliance' ? (node.data as Alliance).mutual_defense ? "#00ff41" : "#00e5ff" : "#fff"}
                className={`${node.type === 'alliance' ? 'stroke-[#0a0a0a] stroke-2 /50' : 'opacity-60'}`}
              />
              <text
                x={node.x + (node.type === 'alliance' ? 10 : 6)}
                y={node.y + 4}
                fill={node.type === 'alliance' ? "#fff" : "#71717a"}
                fontSize={node.type === 'alliance' ? "10" : "8"}
                className={`uppercase pointer-events-none ${node.type === 'alliance' ? 'font-normal' : ''}`}
                style={{ textShadow: "0 0 4px #000" }}
              >
                {node.id}
              </text>
            </g>
          ))}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 p-3 bg-canvas/80 border border-hairline/20 space-y-2">
          <div className="flex items-center gap-2 text-[11px]">
            <div className="w-2 h-2 rounded-full bg-accent-breeze" />
            <span className="text-ink">MUTUAL DEFENSE ALLIANCE</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <div className="w-2 h-2 rounded-full bg-accent-breeze" />
            <span className="text-ink">COOPERATION / DIALOGUE</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <div className="w-2 h-0.5 bg-ink/30" />
            <span className="text-body-mid lowercase">member nation link</span>
          </div>
        </div>

        {/* Alliance Detail Tooltip */}
        {selectedAlliance && (
          <div className="absolute top-4 right-4 w-72 bg-canvas/90 border border-hairline p-4 animate-fade-in/10">
            <div className="flex justify-between items-start mb-2">
              <h4 className="text-accent-breeze font-normal text-lg uppercase tracking-tight">{selectedAlliance.name}</h4>
              <PanelCloseButton onClick={() => setSelectedAlliance(null)} label="Close alliance detail" />
            </div>
            <div className="grid grid-cols-2 gap-4 text-[11px] mb-4">
              <div>
                <div className="text-body-mid uppercase">Budget</div>
                <div className="text-ink font-normal">${selectedAlliance.combined_budget}B</div>
              </div>
              <div>
                <div className="text-body-mid uppercase">Personnel</div>
                <div className="text-ink font-normal">{(selectedAlliance.combined_personnel / 1000000).toFixed(1)}M</div>
              </div>
              <div>
                <div className="text-body-mid uppercase">Mutual Defense</div>
                <div className={`font-normal ${selectedAlliance.mutual_defense ? 'text-accent-breeze' : 'text-accent-sunset'}`}>
                  {selectedAlliance.mutual_defense ? 'ACTIVE' : 'NONE'}
                </div>
              </div>
              <div>
                <div className="text-body-mid uppercase">Est.</div>
                <div className="text-ink">{selectedAlliance.formed_year}</div>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[11px] text-body-mid uppercase">Members</div>
              <div className="flex flex-wrap gap-1">
                {selectedAlliance.member_countries.map(c => (
                  <span key={c} className="px-1 py-0.5 border border-hairline text-[11px] text-ink/80">{c}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllianceNetwork;
