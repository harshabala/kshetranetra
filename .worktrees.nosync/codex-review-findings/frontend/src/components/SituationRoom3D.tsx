'use client';

import React from 'react';

const SituationRoom3D: React.FC = () => {
  return (
    <div className="relative aspect-square md:aspect-video w-full border border-white/10 bg-[#0a0a0a] overflow-hidden group">
      {/* Abstract Grid Backdrop */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#111_1px,transparent_1px),linear-gradient(to_bottom,#111_1px,transparent_1px)] bg-[size:20px_20px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      
      {/* Central Holographic Sphere (SVG) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <svg className="w-full h-full max-w-[50%] animate-spin-slow opacity-20" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="48" fill="none" stroke="#00e5ff" strokeWidth="0.1" strokeDasharray="1 2" />
          <circle cx="50" cy="50" r="40" fill="none" stroke="#00e5ff" strokeWidth="0.05" />
          <path d="M50,2 L50,98 M2,50 L98,50" stroke="#00e5ff" strokeWidth="0.05" />
          <path d="M15,15 L85,85 M15,85 L85,15" stroke="#00e5ff" strokeWidth="0.05" />
        </svg>
      </div>

      {/* Floating Data Nodes */}
      <div className="absolute inset-0">
        {[
          { top: '20%', left: '30%', color: '#00ff41', label: 'NODE_ALPHA' },
          { top: '60%', left: '70%', color: '#ff0040', label: 'THREAT_VECTOR_9' },
          { top: '40%', left: '50%', color: '#ffbf00', label: 'INTEL_CENTRAL' },
          { top: '75%', left: '25%', color: '#00e5ff', label: 'MARITIME_FEED' }
        ].map((node, i) => (
          <div 
            key={i} 
            className="absolute -translate-x-1/2 -translate-y-1/2 group-hover:scale-110 transition-transform duration-500"
            style={{ top: node.top, left: node.left }}
          >
            <div className="relative">
              <div 
                className="w-2 h-2 rounded-full absolute inset-0 animate-ping opacity-75"
                style={{ backgroundColor: node.color }}
              />
              <div 
                className="w-2 h-2 rounded-full relative z-10"
                style={{ backgroundColor: node.color }}
              />
              <div className="absolute top-4 left-4 whitespace-nowrap font-mono text-[8px] font-black tracking-widest text-white/40 group-hover:text-white transition-colors">
                {node.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* HUD Overlays */}
      <div className="absolute top-4 left-4 font-mono text-[9px] text-[#00ff41]/60 space-y-1 font-bold">
        <div>SR_LINK: CONNECTED</div>
        <div>SCAN_DEPTH: 8.4kM</div>
        <div>ENTITY_COUNT: 4,129</div>
      </div>

      <div className="absolute bottom-4 right-4 text-right font-mono text-[9px] text-[#00e5ff]/60 space-y-1 font-bold">
        <div>SITUATION_ROOM_V3</div>
        <div className="text-white/20 italic font-black uppercase">Click to toggle tactical projection</div>
      </div>

      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,1)]" />

      <style jsx>{`
        .animate-spin-slow {
          animation: spin 60s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default SituationRoom3D;
