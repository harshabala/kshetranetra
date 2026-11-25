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
    <div className="w-[300px] h-[400px] bg-canvas border border-hairline rounded-sm overflow-hidden flex flex-col font-mono relative">
       {/* Animated Ambient Background */}
       <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
          {conditions.precipitation === 'rain' && <RainOverlay />}
          {conditions.precipitation === 'snow' && <SnowOverlay />}
          {conditions.precipitation === 'sandstorm' && <SandstormOverlay />}
       </div>

       {/* Header */}
       <div className="p-4 bg-canvas-soft border-b border-hairline flex flex-col z-10">
          <div className="flex justify-between items-center mb-1">
             <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Atmospheric Intel</span>
             <span className="text-[11px] text-slate-700">COORD: AUTOALIGNED</span>
          </div>
          <div className="flex items-center gap-3">
             <WeatherIcon type={conditions.precipitation} />
             <div className="flex flex-col">
                <span className="text-sm font-normal text-ink uppercase">{conditions.precipitation}</span>
                <span className="text-[11px] text-body">{conditions.temperature_c}°C | {conditions.wind_speed_kph} KPH</span>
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
                <span className="text-[11px] text-body-mid font-normal uppercase mb-1">Visibility</span>
                <span className="text-xs font-normal text-body">{conditions.visibility_km} KM</span>
             </div>
             <div className="flex flex-col text-right">
                <span className="text-[11px] text-body-mid font-normal uppercase mb-1">Comm Status</span>
                <span className={`text-xs font-normal ${assessment.comms > 80 ? 'text-accent-breeze' : 'text-accent-sunset'}`}>{assessment.comms}%</span>
             </div>
          </div>
       </div>

       {/* Final Decision Overlay */}
       <div className="p-3 bg-canvas-card/80 border-t border-hairline flex flex-col gap-1 z-10">
          <div className="flex justify-between text-[11px] font-normal text-body-mid uppercase">
             <span>Combined Operability Verdict</span>
             <span className="text-slate-700">REF: WEATHER_DEGRADATION_V12</span>
          </div>
          <div className={`text-center py-1 font-normal text-sm uppercase tracking-caption-mono-sm ${ assessment.verdicts.air === 'NO-GO' || assessment.verdicts.ground === 'NO-GO' ? 'text-hostile' : 'text-accent-breeze' }`}>
            {assessment.verdicts.air === 'NO-GO' ? 'SEVERE DEGRADATION' : 'ADVERSE CONDITIONS ACTIVE'}
          </div>
       </div>
    </div>
  );
};

const ImpactGauge: React.FC<{ label: string; value: number; verdict: string }> = ({ label, value, verdict }) => (
  <div className="space-y-1">
     <div className="flex justify-between items-end">
        <span className="text-[11px] text-body-mid font-normal uppercase tracking-tighter">{label}</span>
        <span className={`text-[11px] font-normal uppercase ${verdict === 'GO' ? 'text-accent-breeze' : verdict === 'MARGINAL' ? 'text-accent-sunset-soft' : 'text-hostile'}`}>
          {verdict} [{value}%]
        </span>
     </div>
     <div className="h-1.5 bg-canvas-card rounded-full overflow-hidden border border-hairline/50 relative">
        <div 
          className={`h-full transition-all duration-500 ${verdict === 'GO' ? 'bg-accent-breeze' : verdict === 'MARGINAL' ? 'bg-amber-500' : 'bg-red-600'}`}
          style={{ width: `${value}%` }} 
        />
     </div>
  </div>
);

const WeatherIcon: React.FC<{ type: string }> = ({ type }) => {
  if (type === 'none') {
    return (
      <svg className="w-7 h-7 text-accent-sunset-soft" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
      </svg>
    );
  }
  if (type === 'rain') {
    return (
      <svg className="w-7 h-7 text-accent-breeze" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>
      </svg>
    );
  }
  if (type === 'snow') {
    return (
      <svg className="w-7 h-7 text-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>
      </svg>
    );
  }
  if (type === 'sandstorm') {
    return (
      <svg className="w-7 h-7 text-accent-sunset" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>
      </svg>
    );
  }
  if (type === 'fog') {
    return (
      <svg className="w-7 h-7 text-body-mid" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>
      </svg>
    );
  }
  return (
    <svg className="w-7 h-7 text-body-mid" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
    </svg>
  );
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
