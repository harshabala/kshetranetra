'use client';

import React, { useEffect, useState } from 'react';

const INTEL_ALERTS = [
  "SIGINT: UNUSUAL SIGNAL DENSITY DETECTED IN SAHEL SECTOR 4",
  "IMINT: CARRIER STRIKE GROUP 5 COMMENCING REPLENISHMENT AT SEA",
  "CYBER: SYSTEMIC BRUTE-FORCE ATTEMPTS TARGETING ENERGY GRID NODES",
  "DIPLOMATIC: EMBASSY EVACUATIONS ORDERED IN THREE MAJOR THEATERS",
  "LOGISTICS: 14% SATURATION OF STRATEGIC AIRLIFT CAPACITY REACHED",
  "KINETIC: ARTILLERY EXCHANGE REPORTED NEAR CONTROVERSIAL BUFFER ZONE",
  "OSINT: SOCIAL MEDIA TRENDS INDICATE CIVIL UNREST SPIKE IN REGION X"
];

const IntelligenceTicker: React.FC = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % INTEL_ALERTS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-[#ff0040]/10 border-y border-[#ff0040]/30 py-2 overflow-hidden whitespace-nowrap font-mono text-[10px] font-black tracking-[0.2em] relative">
      <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-[#0a0a0a] to-transparent z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-[#0a0a0a] to-transparent z-10" />
      
      <div className="flex items-center gap-12 animate-marquee">
        <span className="text-[#ff0040] shrink-0">CRITICAL_INTEL // </span>
        <span className="text-white shrink-0">{INTEL_ALERTS[index]}</span>
        <span className="text-[#ff0040] shrink-0"> // 0xCC459 // </span>
        <span className="text-white shrink-0">{INTEL_ALERTS[(index + 1) % INTEL_ALERTS.length]}</span>
        <span className="text-[#ff0040] shrink-0"> // END_TRANSMISSION</span>
      </div>

      <style jsx>{`
        .animate-marquee {
          animation: marquee 20s linear infinite;
        }
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
};

export default IntelligenceTicker;
