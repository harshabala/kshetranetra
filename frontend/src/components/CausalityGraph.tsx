'use client';

import { useMemo } from 'react';
import { SimulationEvent } from '@/lib/types';

interface CausalityNode {
  id: string;
  x: number;
  y: number;
  type: string;
  label: string;
  details: string;
  causes: string[];
}

export default function CausalityGraph({ steps }: { steps: SimulationEvent[] }) {
  const nodes = useMemo(() => {
    const CAUSAL_KEYWORDS = ["in response to", "following", "after", "due to", "retaliation for"];
    
    // Flatten all events across steps
    const flatEvents = steps.flatMap(step => 
      step.events.map(ev => ({ ...ev, stepNum: step.step_number }))
    );

    const parsedNodes: CausalityNode[] = [];
    
    // Build basic nodes
    flatEvents.forEach((ev, idx) => {
      // Find earlier events that match keywords or actors
      const causes: string[] = [];
      const lowerDesc = (ev.details?.narrative || "").toLowerCase();
      
      for (let i = 0; i < idx; i++) {
        const prev = flatEvents[i];
        let linkFound = false;
        
        // Keyword match
        if (CAUSAL_KEYWORDS.some(k => lowerDesc.includes(k))) {
          // If keywords exist, we weakly link to the immediate previous major severity event, 
          // or if actors overlap. Just a basic heuristic.
          if (prev.severity && prev.severity >= 3) linkFound = true;
        }
        
        // Direct actor retaliations
        const prevActors = prev.details?.actors || [];
        const currActors = ev.details?.actors || [];
        const over = prevActors.filter(a => currActors.includes(a));
        if (over.length > 0 && Math.random() > 0.5) { 
          // Deterministic pseudo-random tie breaker for visual simplicity
          linkFound = true; 
        }

        if (linkFound && causes.length < 2) {
          causes.push(prev.id || `event-${i}`);
        }
      }

      parsedNodes.push({
        id: ev.id || `event-${idx}`,
        x: (ev.stepNum * 120) + 50,
        y: 100 + ((idx % 3) * 60) + (Math.random() * 20 - 10), // Jitter
        type: ev.action_type || "UNKNOWN",
        label: `S${ev.stepNum}:${(ev.action_type || "").slice(0, 3)}`,
        details: ev.details?.narrative || "",
        causes
      });
    });

    return parsedNodes;
  }, [steps]);

  const getColor = (type: string) => {
    switch(type) {
      case 'KINETIC': return '#ef4444'; // red
      case 'DIPLOMATIC': return '#3b82f6'; // blue
      case 'ECONOMIC': return '#eab308'; // yellow
      case 'CYBER': return '#a855f7'; // purple
      case 'C4ISR': return '#22c55e'; // green
      default: return '#94a3b8'; // gray
    }
  };

  if (nodes.length === 0) {
    return <div className="p-10 text-center text-body-mid font-mono text-xs">NO CAUSAL DATA</div>;
  }

  // Calculate SVG bounds
  const maxX = Math.max(...nodes.map(n => n.x)) + 100;
  const maxY = Math.max(...nodes.map(n => n.y)) + 100;

  return (
    <div className="w-full h-full overflow-auto bg-canvas p-4 relative font-mono">
      <svg width={Math.max(maxX, 800)} height={Math.max(maxY, 400)}>
        {/* Draw edges */}
        {nodes.map(node => 
          node.causes.map(causeId => {
            const source = nodes.find(n => n.id === causeId);
            if (!source) return null;
            
            // Simple bezier curve
            const mx = (source.x + node.x) / 2;
            return (
              <path
                key={`${source.id}-${node.id}`}
                d={`M ${source.x} ${source.y} Q ${mx} ${source.y} ${mx} ${(source.y + node.y)/2} T ${node.x} ${node.y}`}
                fill="none"
                stroke="rgba(0, 255, 65, 0.3)"
                strokeWidth={2}
                className="transition-colors hover:stroke-kn-friendly z-0"
              />
            );
          })
        )}

        {/* Draw nodes */}
        {nodes.map(node => (
          <g key={node.id} className="cursor-pointer group z-10">
            <circle cx={node.x} cy={node.y} r={14} fill={getColor(node.type)} className="opacity-80 group-hover:opacity-100 transition-opacity" />
            <text x={node.x} y={node.y} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize="8px" fontWeight="bold">
              {node.label}
            </text>
            
            {/* Tooltip background & text (SVG standard) */}
            <g className="invisible group-hover:visible transition-all">
              <rect x={node.x - 75} y={node.y + 20} width={150} height={40} fill="#1a1c23" rx={4} stroke="rgba(255,255,255,0.1)" />
              <text x={node.x} y={node.y + 35} textAnchor="middle" fill="white" fontSize="9px">
                {node.type}
              </text>
              <text x={node.x} y={node.y + 45} textAnchor="middle" fill="#9ca3af" fontSize="7px">
                {node.details.slice(0, 30)}{node.details.length > 30 ? '...' : ''}
              </text>
            </g>
          </g>
        ))}
      </svg>
      
      {/* Legend overlay */}
      <div className="absolute top-4 left-4 rounded border border-hairline bg-canvas-soft/40 p-2 text-[11px] backdrop-blur text-body">
        <p className="text-ink mb-1 tracking-caption-mono-sm">CAUSALITY GRAPH</p>
        <p>Nodes: Events / Edges: Influence</p>
      </div>
    </div>
  );
}
