'use client'

import React, { useMemo } from 'react';

interface WeatherConditions {
  temperature_c: number;
  wind_speed_kph: number;
  visibility_km: number;
  precipitation: 'none' | 'rain' | 'snow' | 'sandstorm' | 'fog';
  sea_state: number;
  cloud_ceiling_m: number;
}

interface Props {
  conditions: WeatherConditions;
}

export const WeatherImpact: React.FC<Props> = ({ conditions }) => {
  const assessment = useMemo(() => {
    let ground = 100;
    let air = 100;
    let naval = 100;
    let comms = 100;

    // Precipitation Impacts
    if (conditions.precipitation === 'rain') {
      ground -= 30;
      air -= 40;
      visibility: conditions.visibility_km < 2 ? 'NO-GO' : 'MARGINAL';
    } else if (conditions.precipitation === 'snow') {
      ground -= 50;
      air -= 70;
      naval -= 30;
    } else if (conditions.precipitation === 'sandstorm') {
      ground -= 60;
      air -= 95;
      visibility: 'NO-GO';
      comms -= 40;
    } else if (conditions.precipitation === 'fog') {
      air -= 80;
      ground -= 10;
    }

    // Wind Impacts
    if (conditions.wind_speed_kph > 80) {
      air = 0;
      naval -= 60;
    } else if (conditions.wind_speed_kph > 50) {
      air -= 50;
      naval -= 30;
    }

    // Sea State Impact
    if (conditions.sea_state > 6) naval = 0;
    else if (conditions.sea_state > 4) naval -= 50;

    // Visibility and Cloud Ceiling
    if (conditions.visibility_km < 1 || conditions.cloud_ceiling_m < 300) air -= 60;

    const getVerdict = (val: number) => val > 70 ? 'GO' : val > 30 ? 'MARGINAL' : 'NO-GO';

    return {
      ground: Math.max(0, ground),
      air: Math.max(0, air),
      naval: Math.max(0, naval),
      comms: Math.max(0, comms),
      verdicts: {
        ground: getVerdict(ground),
        air: getVerdict(air),
        naval: getVerdict(naval)
      }
    };
  }, [conditions]);

  return (
    <div className="w-[300px] h-[400px] bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden flex flex-col font-mono shadow-xl relative">
       {/* Animated Ambient Background */}
       <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
          {conditions.precipitation === 'rain' && <RainOverlay />}
          {conditions.precipitation === 'snow' && <SnowOverlay />}
          {conditions.precipitation === 'sandstorm' && <SandstormOverlay />}
       </div>

       {/* Header */}
       <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex flex-col z-10">
          <div className="flex justify-between items-center mb-1">
             <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Atmospheric Intel</span>
             <span className="text-[9px] text-slate-700">COORD: AUTOALIGNED</span>
          </div>
          <div className="flex items-center gap-3">
             <WeatherIcon type={conditions.precipitation} />
             <div className="flex flex-col">
                <span className="text-sm font-black text-white uppercase">{conditions.precipitation}</span>
                <span className="text-[10px] text-slate-400">{conditions.temperature_c}°C | {conditions.wind_speed_kph} KPH</span>
             </div>
          </div>
       </div>

       {/* Impact Gauges */}
       <div className="flex-1 p-4 space-y-4 z-10">
          <ImpactGauge label="Ground Mobility" value={assessment.ground} verdict={assessment.verdicts.ground} />
          <ImpactGauge label="Air Operations" value={assessment.air} verdict={assessment.verdicts.air} />
          <ImpactGauge label="Naval Presence" value={assessment.naval} verdict={assessment.verdicts.naval} />
          
          <div className="grid grid-cols-2 gap-4 pt-2">
             <div className="flex flex-col">
                <span className="text-[8px] text-slate-600 font-bold uppercase mb-1">Visibility</span>
                <span className="text-xs font-black text-slate-300">{conditions.visibility_km} KM</span>
             </div>
             <div className="flex flex-col text-right">
                <span className="text-[8px] text-slate-600 font-bold uppercase mb-1">Comm Status</span>
                <span className={`text-xs font-black ${assessment.comms > 80 ? 'text-green-500' : 'text-amber-500'}`}>{assessment.comms}%</span>
             </div>
          </div>
       </div>

       {/* Final Decision Overlay */}
       <div className="p-3 bg-slate-900/80 border-t border-slate-800 flex flex-col gap-1 z-10">
          <div className="flex justify-between text-[8px] font-bold text-slate-600 uppercase">
             <span>Combined Operability Verdict</span>
             <span className="text-slate-700">REF: WEATHER_DEGRADATION_V12</span>
          </div>
          <div className={`text-center py-1 font-black text-sm uppercase tracking-widest ${
            assessment.verdicts.air === 'NO-GO' || assessment.verdicts.ground === 'NO-GO' ? 'text-red-500' : 'text-blue-500'
          }`}>
            {assessment.verdicts.air === 'NO-GO' ? 'SEVERE DEGRADATION' : 'ADVERSE CONDITIONS ACTIVE'}
          </div>
       </div>
    </div>
  );
};

const ImpactGauge: React.FC<{ label: string; value: number; verdict: string }> = ({ label, value, verdict }) => (
  <div className="space-y-1">
     <div className="flex justify-between items-end">
        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">{label}</span>
        <span className={`text-[9px] font-black uppercase ${verdict === 'GO' ? 'text-green-400' : verdict === 'MARGINAL' ? 'text-amber-400' : 'text-red-500'}`}>
          {verdict} [{value}%]
        </span>
     </div>
     <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800/50 relative">
        <div 
          className={`h-full transition-all duration-1000 ${verdict === 'GO' ? 'bg-green-500' : verdict === 'MARGINAL' ? 'bg-amber-500' : 'bg-red-600'}`}
          style={{ width: `${value}%` }} 
        />
     </div>
  </div>
);

const WeatherIcon: React.FC<{ type: string }> = ({ type }) => {
  const icons: any = {
    none: "☀️",
    rain: "🌧️",
    snow: "🌨️",
    sandstorm: "🏜️",
    fog: "🌫️"
  };
  return <span className="text-3xl filter drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">{icons[type] || "☁️"}</span>;
};

// CSS-only animated Overlays
const RainOverlay = () => (
   <div className="absolute inset-0">
      <div className="absolute top-0 left-0 w-full h-[500%] animate-[rain_2s_linear_infinite]" 
           style={{ background: 'linear-gradient(to bottom, transparent, rgba(59, 130, 246, 0.2) 5%, transparent 10%)', backgroundSize: '100% 50px' }} />
      <style jsx>{`
         @keyframes rain { 100% { transform: translateY(-70%); } }
      `}</style>
   </div>
);

const SnowOverlay = () => (
   <div className="absolute inset-0">
      <div className="absolute top-0 left-0 w-full h-[200%] animate-[snow_10s_linear_infinite]" 
           style={{ background: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
      <style jsx>{`
         @keyframes snow { 0% { transform: translateY(-50%); } 100% { transform: translateY(0); } }
      `}</style>
   </div>
);

const SandstormOverlay = () => (
   <div className="absolute inset-0 bg-amber-900/10 mix-blend-overlay">
      <div className="absolute inset-0 animate-[sand_5s_linear_infinite] opacity-40" 
           style={{ backgroundImage: 'repeating-linear-gradient(45deg, #d97706 0, #d97706 1px, transparent 0, transparent 50%)', backgroundSize: '15px 15px' }} />
      <style jsx>{`
         @keyframes sand { 0% { transform: translate(-5%, -5%); } 100% { transform: translate(5%, 5%); } }
      `}</style>
   </div>
);
