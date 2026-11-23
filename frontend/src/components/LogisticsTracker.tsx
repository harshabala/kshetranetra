'use client'

import React from 'react';

interface SupplyLine {
  from: string;
  to: string;
  status: 'active' | 'threatened' | 'cut';
  carrying: string;
  capacity_pct: number;
}

interface Stockpiles {
  fuel_days: number;
  ammo_days: number;
  food_days: number;
  medical_days: number;
  spare_parts_days: number;
}

interface ResupplyItem {
  date: string;
  type: string;
  quantity: string;
  status: 'confirmed' | 'pending' | 'delayed' | 'cancelled';
}

interface Props {
  logistics: {
    supply_lines: SupplyLine[];
    stockpiles: Stockpiles;
    consumption_rate: { fuel_per_day: number; ammo_per_day: number; food_per_day: number };
    resupply_schedule: ResupplyItem[];
  };
}

const LINE_COLORS: Record<string, string> = {
  active: 'border-accent-breeze bg-canvas-soft text-accent-breeze',
  threatened: 'border-accent-sunset bg-canvas-soft text-accent-sunset-soft',
  cut: 'border-hostile bg-canvas-soft text-hostile border-dashed'
};

const SCHEDULE_COLORS: Record<string, string> = {
  confirmed: 'text-accent-breeze bg-canvas-soft border-hairline',
  pending: 'text-accent-breeze bg-canvas-soft/20 border-blue-800',
  delayed: 'text-accent-sunset-soft bg-canvas-soft border-hairline',
  cancelled: 'text-hostile bg-canvas-soft border-hairline line-through'
};

export const LogisticsTracker: React.FC<Props> = ({ logistics }) => {
  const { supply_lines, stockpiles, consumption_rate, resupply_schedule } = logistics;
  const stockpileEntries: [string, number][] = [
    ['Fuel', stockpiles.fuel_days],
    ['Ammo', stockpiles.ammo_days],
    ['Food', stockpiles.food_days],
    ['Medical', stockpiles.medical_days],
    ['Spares', stockpiles.spare_parts_days]
  ];
  const hasCritical = stockpileEntries.some(([, d]) => d < 7);

  return (
    <div className={`w-full bg-canvas text-body font-mono border overflow-hidden ${hasCritical ? 'border-red-600 animate-pulse' : 'border-hairline'}`}>
      {/* Alert Banner */}
      {hasCritical && (
        <div className="p-2 bg-canvas-soft border-b border-hairline text-center">
          <span className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm">⚠ CRITICAL SUPPLY WARNING — STOCKPILE BELOW 7 DAYS ⚠</span>
        </div>
      )}

      <div className="p-4 bg-canvas-soft border-b border-hairline">
        <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Logistics Command</span>
        <h2 className="text-xl font-normal text-ink uppercase tracking-tight">Supply Chain Status</h2>
      </div>

      <div className="p-6 space-y-8">
        {/* Supply Lines */}
        <div>
          <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-4 block">Supply Lines</span>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {supply_lines.map((line, i) => (
              <div key={i} className={`p-3 border-2 rounded ${LINE_COLORS[line.status]}`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[11px] font-normal uppercase">{line.from} → {line.to}</span>
                  <span className="text-[11px] font-normal uppercase px-1.5 py-0.5 border rounded">{line.status}</span>
                </div>
                <div className="text-[11px] opacity-70 mb-2">Carrying: {line.carrying}</div>
                <div className="h-1.5 bg-canvas-card overflow-hidden">
                  <div className={`h-full ${line.capacity_pct > 70 ? 'bg-accent-breeze' : line.capacity_pct > 40 ? 'bg-amber-500' : 'bg-hostile'}`}
                    style={{ width: `${line.capacity_pct}%` }} />
                </div>
                <div className="text-[11px] text-right mt-1 opacity-60">{line.capacity_pct}% capacity</div>
              </div>
            ))}
          </div>
        </div>

        {/* Stockpile Gauges */}
        <div>
          <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-4 block">Stockpile Reserves</span>
          <div className="flex flex-wrap gap-6 justify-center">
            {stockpileEntries.map(([name, days]) => (
              <StockpileRing key={name} name={name} days={days} />
            ))}
          </div>
        </div>

        {/* Consumption Rate */}
        <div className="grid grid-cols-3 gap-4">
          <ConsumptionCard label="Fuel Burn" rate={consumption_rate.fuel_per_day} unit="tons/day" remaining={stockpiles.fuel_days} />
          <ConsumptionCard label="Ammo Expenditure" rate={consumption_rate.ammo_per_day} unit="rounds/day" remaining={stockpiles.ammo_days} />
          <ConsumptionCard label="Rations" rate={consumption_rate.food_per_day} unit="packs/day" remaining={stockpiles.food_days} />
        </div>

        {/* Resupply Schedule */}
        <div>
          <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-4 block">Resupply Schedule</span>
          <div className="space-y-2">
            {resupply_schedule.map((item, i) => (
              <div key={i} className="flex items-center gap-4 p-3 bg-canvas-card/20 border border-hairline rounded">
                <span className="text-[11px] text-body-mid font-normal w-20 shrink-0">{item.date}</span>
                <span className="text-[11px] text-body flex-1">{item.type} — {item.quantity}</span>
                <span className={`text-[11px] font-normal uppercase px-2 py-0.5 border rounded ${SCHEDULE_COLORS[item.status]}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const StockpileRing: React.FC<{ name: string; days: number }> = ({ name, days }) => {
  const pct = Math.min(100, (days / 30) * 100);
  const color = days < 7 ? '#ef4444' : days < 14 ? '#f59e0b' : '#22c55e';
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="90" height="90" className="transform -rotate-90">
        <circle cx="45" cy="45" r={r} fill="none" stroke="#1e293b" strokeWidth="6" />
        <circle cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-1000" />
      </svg>
      <div className="flex flex-col items-center -mt-[62px] mb-4">
        <span className="text-lg font-normal" style={{ color }}>{days}</span>
        <span className="text-[11px] text-body-mid uppercase font-normal">days</span>
      </div>
      <span className="text-[11px] text-body font-normal uppercase">{name}</span>
    </div>
  );
};

const ConsumptionCard: React.FC<{ label: string; rate: number; unit: string; remaining: number }> = ({ label, rate, unit, remaining }) => (
  <div className="p-4 bg-canvas-card/20 border border-hairline rounded text-center">
    <span className="text-[11px] text-body-mid font-normal uppercase block mb-1">{label}</span>
    <span className="text-xl font-normal text-ink">{rate.toLocaleString()}</span>
    <span className="text-[11px] text-body-mid block">{unit}</span>
    <div className="mt-3 pt-3 border-t border-hairline">
      <span className="text-[11px] text-body-mid uppercase font-normal">Days Remaining</span>
      <span className={`text-lg font-normal block ${remaining < 7 ? 'text-hostile' : remaining < 14 ? 'text-accent-sunset-soft' : 'text-accent-breeze'}`}>{remaining}</span>
    </div>
  </div>
);
