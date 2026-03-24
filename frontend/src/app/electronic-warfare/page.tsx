'use client'

import React from 'react';
import { ElectronicWarfare } from '@/components/ElectronicWarfare';

const spectrumData = [
  { frequency_band: "HF (3-30 MHz)", usage: "Long-range voice & data comm", status: "contested" as const },
  { frequency_band: "VHF (30-300 MHz)", usage: "Tactical radio, air-ground", status: "clear" as const },
  { frequency_band: "UHF (300-3000 MHz)", usage: "SATCOM, tactical data link", status: "contested" as const },
  { frequency_band: "L-Band (1-2 GHz)", usage: "GPS, IFF, ADS-B", status: "jammed" as const },
  { frequency_band: "S-Band (2-4 GHz)", usage: "Surveillance radar, weather", status: "clear" as const },
  { frequency_band: "C-Band (4-8 GHz)", usage: "SATCOM, telemetry", status: "contested" as const },
  { frequency_band: "X-Band (8-12 GHz)", usage: "Fire control radar, SAR", status: "denied" as const },
  { frequency_band: "Ku-Band (12-18 GHz)", usage: "VSAT, UAV links", status: "jammed" as const }
];

const ewAssets = [
  { name: "EA-18G Growler Sqn", type: "jammer" as const, range_km: 180, status: "active" as const },
  { name: "RC-135 Rivet Joint", type: "interceptor" as const, range_km: 500, status: "active" as const },
  { name: "AN/ALQ-99 Pod Array", type: "jammer" as const, range_km: 120, status: "active" as const },
  { name: "MALD-J Decoy Wing", type: "decoy" as const, range_km: 900, status: "standby" as const },
  { name: "Krasukha-4 (Enemy)", type: "jammer" as const, range_km: 300, status: "active" as const },
  { name: "Cyber EW Cell Alpha", type: "cyber" as const, range_km: 0, status: "active" as const }
];

const threats = [
  { source: "Krasukha-4 System", type: "Broadband Jammer", frequency: "X-Band", power_dbm: 85, bearing_deg: 45 },
  { source: "Murmansk-BN", type: "HF Jammer", frequency: "HF", power_dbm: 120, bearing_deg: 355 },
  { source: "RB-341V Leer-3", type: "Cellular Jammer", frequency: "UHF", power_dbm: 60, bearing_deg: 120 },
  { source: "Unknown Emitter", type: "GPS Spoofer", frequency: "L-Band", power_dbm: 45, bearing_deg: 270 }
];

export default function EWPage() {
  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-6 font-mono">
      <div className="border-b border-slate-800 pb-6">
        <div className="text-green-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Spectrum Operations</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Electronic Warfare Operations</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Electromagnetic spectrum monitoring, jamming operations, and threat detection across all frequency bands.</p>
      </div>

      <ElectronicWarfare spectrum={spectrumData} ew_assets={ewAssets} threats={threats} />

      {/* Doctrine Brief */}
      <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
          <span className="w-1 h-4 bg-green-500" /> Electromagnetic Spectrum Dominance Doctrine
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-green-400 uppercase">Electronic Attack (EA)</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Employment of electromagnetic energy, directed energy, or anti-radiation weapons to attack personnel, facilities, or equipment with the intent of degrading, neutralizing, or destroying enemy combat capability. Includes jamming, electromagnetic pulse, and directed energy weapons.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-green-400 uppercase">Electronic Protection (EP)</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Actions taken to protect personnel, facilities, and equipment from any effects of friendly or enemy employment of EW that degrade, neutralize, or destroy friendly combat capability. Includes frequency hopping, spread spectrum, and ECCM techniques.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-green-400 uppercase">Electronic Support (ES)</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Actions tasked by or under the direct control of an operational commander to search for, intercept, identify, and locate sources of intentional and unintentional radiated electromagnetic energy for immediate threat recognition, targeting, and planning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
