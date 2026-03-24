'use client'

import React, { useState } from 'react';
import { SimulationEngine } from '@/components/SimulationEngine';
import { OrderOfBattle } from '@/components/OrderOfBattle';
import { LogisticsTracker } from '@/components/LogisticsTracker';
import { CommunicationsPanel } from '@/components/CommunicationsPanel';

const TABS = ['BATTLEFIELD', 'ORBAT', 'LOGISTICS', 'COMMS'] as const;
type TabName = typeof TABS[number];

// === ORBAT DATA: India vs Pakistan ===
const indiaOrbat = {
  side: "INDIA — BLUE FORCE",
  corps: [
    {
      name: "II Corps (Strike)",
      commander: "Lt Gen R.S. Mehta",
      divisions: [
        { name: "1st Armoured Division", type: "Armor", strength: 92, equipment: ["T-90S Bhishma", "BMP-2 Sarath", "NAMICA ATGM"], status: "combat_ready" as const },
        { name: "14th RAPID Division", type: "Mech Infantry", strength: 85, equipment: ["BMP-2", "Ajeya MBT", "M777 Howitzer"], status: "combat_ready" as const },
        { name: "4th Infantry Division", type: "Infantry", strength: 78, equipment: ["INSAS Rifle", "Milan ATGM", "Bofors FH-77B"], status: "engaged" as const }
      ]
    },
    {
      name: "X Corps (Holding)",
      commander: "Lt Gen A.K. Singh",
      divisions: [
        { name: "16th Infantry Division", type: "Infantry", strength: 90, equipment: ["AK-203", "Carl Gustaf M3", "L70 AA Gun"], status: "combat_ready" as const },
        { name: "25th Infantry Division", type: "Mountain", strength: 70, equipment: ["High-altitude gear", "Dhruv Helicopter", "Bofors FH-77B"], status: "reserves" as const }
      ]
    },
    {
      name: "XXI Corps (Strike Reserve)",
      commander: "Lt Gen P. Verma",
      divisions: [
        { name: "33rd Armoured Division", type: "Armor", strength: 88, equipment: ["Arjun Mk1A", "T-72 Ajeya", "Pinaka MBRL"], status: "reserves" as const },
        { name: "36th Infantry Division (RAPID)", type: "Mech Infantry", strength: 82, equipment: ["BMP-2", "T-90S", "Dhanush 155mm"], status: "reserves" as const },
        { name: "55th Para Brigade", type: "Airborne", strength: 95, equipment: ["INSAS Para", "Carl Gustaf", "C-17 Delivery"], status: "combat_ready" as const }
      ]
    }
  ]
};

const pakistanOrbat = {
  side: "PAKISTAN — RED FORCE",
  corps: [
    {
      name: "I Corps (Strike)",
      commander: "Lt Gen Asif Ghafoor",
      divisions: [
        { name: "6th Armoured Division", type: "Armor", strength: 88, equipment: ["Al-Khalid MBT", "Type 85-IIAP", "Baktar Shikan ATGM"], status: "combat_ready" as const },
        { name: "17th Infantry Division", type: "Mech Infantry", strength: 75, equipment: ["M113 APC", "Al-Zarrar MBT", "M109 SP Howitzer"], status: "engaged" as const },
        { name: "37th Infantry Division", type: "Infantry", strength: 80, equipment: ["G3 Rifle", "TOW ATGM", "M101 Howitzer"], status: "combat_ready" as const }
      ]
    },
    {
      name: "II Corps (Southern)",
      commander: "Lt Gen Saeed Ahmad",
      divisions: [
        { name: "14th Infantry Division", type: "Infantry", strength: 82, equipment: ["G3 Rifle", "Type 56 AA", "M198 Howitzer"], status: "combat_ready" as const },
        { name: "18th Infantry Division", type: "Infantry", strength: 65, equipment: ["G3 Rifle", "ZPU-4 AA", "D-30 Howitzer"], status: "retreating" as const }
      ]
    },
    {
      name: "Army Strategic Forces",
      commander: "Lt Gen Khalid Kidwai",
      divisions: [
        { name: "Missile Group (Shaheen)", type: "Artillery", strength: 95, equipment: ["Shaheen-II MRBM", "Babur GLCM", "Nasr SRBM"], status: "combat_ready" as const },
        { name: "Special Service Group", type: "Special Forces", strength: 90, equipment: ["HK MP5", "Barrett M82", "Night Vision"], status: "reserves" as const },
        { name: "Air Defense Command", type: "Air Defense", strength: 72, equipment: ["HQ-9 SAM", "FM-90 SHORAD", "Spada 2000"], status: "engaged" as const }
      ]
    }
  ]
};

// === LOGISTICS DATA ===
const logisticsData = {
  supply_lines: [
    { from: "Amritsar Depot", to: "Forward Operating Base Alpha", status: "active" as const, carrying: "Fuel & Ammunition", capacity_pct: 85 },
    { from: "Jodhpur Logistics Hub", to: "FOB Bravo (Thar Sector)", status: "threatened" as const, carrying: "Water & Rations", capacity_pct: 55 },
    { from: "Pathankot Air Base", to: "Mountain Post Charlie", status: "active" as const, carrying: "Medical & Ammo", capacity_pct: 70 },
    { from: "Suratgarh Cantonment", to: "FOB Delta", status: "cut" as const, carrying: "Heavy Equipment", capacity_pct: 0 },
    { from: "Jamnagar Naval Base", to: "Offshore Patrol Group", status: "active" as const, carrying: "Fuel & Provisions", capacity_pct: 92 }
  ],
  stockpiles: { fuel_days: 18, ammo_days: 12, food_days: 22, medical_days: 5, spare_parts_days: 8 },
  consumption_rate: { fuel_per_day: 4500, ammo_per_day: 12000, food_per_day: 35000 },
  resupply_schedule: [
    { date: "D+3", type: "Ammunition Convoy", quantity: "450 tons", status: "confirmed" as const },
    { date: "D+4", type: "Fuel Tanker Train", quantity: "220,000 liters", status: "confirmed" as const },
    { date: "D+5", type: "Medical Airdrop", quantity: "85 pallets", status: "pending" as const },
    { date: "D+6", type: "Spare Parts Shipment", quantity: "120 tons", status: "delayed" as const },
    { date: "D+7", type: "Ration Resupply", quantity: "50,000 packs", status: "pending" as const },
    { date: "D+8", type: "Heavy Equipment Transport", quantity: "24 vehicles", status: "cancelled" as const }
  ]
};

// === COMMUNICATIONS DATA ===
const commsMessages = [
  { id: "m1", timestamp: "2024-03-15T06:00:00Z", from: "ARTY CMD", to: "II CORPS HQ", priority: "FLASH" as const, classification: "SECRET" as const, subject: "COUNTER-BATTERY FIRE MISSION APPROVED", body: "Fire mission Bravo-7 approved. 12x Dhanush 155mm to engage enemy artillery position at Grid 42R MU 15234 67890. Time on target: 0615Z. Ceasefire window closes at 0645Z. Report BDA immediately.", channel: "ENCRYPTED_DATA" as const },
  { id: "m2", timestamp: "2024-03-15T05:45:00Z", from: "1 ARMD DIV", to: "II CORPS HQ", priority: "IMMEDIATE" as const, classification: "SECRET" as const, subject: "ENEMY ARMOR CONTACT — REQUEST CAS", body: "Contact report: Estimated 2 squadrons enemy armor at Grid 42R MU 18900 65400. Engaging with T-90S. Request immediate close air support. Priority target: enemy formation moving southwest.", channel: "HF_RADIO" as const },
  { id: "m3", timestamp: "2024-03-15T05:30:00Z", from: "AIR OPS", to: "ALL UNITS", priority: "FLASH" as const, classification: "TOP_SECRET" as const, subject: "AIR SUPERIORITY ACHIEVED — SECTOR NORTH", body: "Air superiority confirmed in Sector North. 4x enemy aircraft destroyed. CAP established. All units clear for movement along MSR Alpha.", channel: "SATCOM" as const },
  { id: "m4", timestamp: "2024-03-15T05:15:00Z", from: "INT CELL", to: "CORPS CMD", priority: "PRIORITY" as const, classification: "SECRET" as const, subject: "SIGINT: ENEMY RESERVES MOBILIZING", body: "SIGINT intercept confirms enemy strategic reserve (SSG battalion) departing garrison at 0500Z. Estimated arrival at contact area: D+2. Recommend pre-emptive strike on route.", channel: "ENCRYPTED_DATA" as const },
  { id: "m5", timestamp: "2024-03-15T05:00:00Z", from: "FOB ALPHA", to: "LOG CMD", priority: "PRIORITY" as const, classification: "CONFIDENTIAL" as const, subject: "AMMUNITION STATUS — CRITICAL FOR 155MM", body: "Current stockpile 155mm rounds: 340 (below operational threshold of 500). Request emergency resupply within 12 hours. Rate of fire cannot be sustained beyond D+1 at current tempo.", channel: "HF_RADIO" as const },
  { id: "m6", timestamp: "2024-03-15T04:45:00Z", from: "MEDEVAC", to: "MED CMD", priority: "FLASH" as const, classification: "UNCLASSIFIED" as const, subject: "MASS CASUALTY EVENT — FOB BRAVO", body: "IED strike on patrol. 8 WIA, 2 KIA. Requesting immediate MEDEVAC — 2x Dhruv required. Landing zone secured at Grid 42R MU 16700 64200.", channel: "FIELD_PHONE" as const },
  { id: "m7", timestamp: "2024-03-15T04:30:00Z", from: "RECON PLT", to: "BDE HQ", priority: "IMMEDIATE" as const, classification: "SECRET" as const, subject: "ENEMY MINEFIELD DETECTED", body: "Recon patrol has identified dense anti-tank minefield along Phase Line Bravo, Grid 42R MU 17500-18200. Width estimated 500m. Recommend breach team with Sarvatra bridge layers.", channel: "HF_RADIO" as const },
  { id: "m8", timestamp: "2024-03-15T04:15:00Z", from: "CYBER CMD", to: "STRATCOM", priority: "PRIORITY" as const, classification: "TOP_SECRET" as const, subject: "SUCCESSFUL NETWORK PENETRATION", body: "Cyber unit has gained persistent access to enemy tactical communication network (TCCS). Monitoring real-time enemy C2 traffic. Duration of access estimated 48-72 hours before detection.", channel: "ENCRYPTED_DATA" as const },
  { id: "m9", timestamp: "2024-03-15T04:00:00Z", from: "NAVAL OPS", to: "JT FORCES HQ", priority: "ROUTINE" as const, classification: "CONFIDENTIAL" as const, subject: "CARRIER GROUP STATUS UPDATE", body: "INS Vikramaditya battle group now at station 200nm southwest of Karachi. Flight ops commenced. 24-hour CAP established. No contact with enemy naval units.", channel: "SATCOM" as const },
  { id: "m10", timestamp: "2024-03-15T03:45:00Z", from: "PARA BDE", to: "XXI CORPS HQ", priority: "ROUTINE" as const, classification: "CONFIDENTIAL" as const, subject: "55TH PARA BRIGADE — READY STATUS", body: "55th Para Brigade reports all elements at H-Hour minus 6 readiness. Loadout complete. C-17 fleet standing by at Agra. Awaiting EXECUTE order for Operation Thunderbolt.", channel: "ENCRYPTED_DATA" as const },
  { id: "m11", timestamp: "2024-03-15T03:30:00Z", from: "ENG BN", to: "X CORPS HQ", priority: "PRIORITY" as const, classification: "UNCLASSIFIED" as const, subject: "BRIDGE CONSTRUCTION COMPLETE", body: "Bailey bridge at Grid 42R MU 14800 68000 is operational. MLC 70 rated. Ready for armored traffic. Recommend immediate exploitation before enemy counter-action.", channel: "FIELD_PHONE" as const },
  { id: "m12", timestamp: "2024-03-15T03:00:00Z", from: "AWACS", to: "AIR DEF CMD", priority: "IMMEDIATE" as const, classification: "SECRET" as const, subject: "TRACKING ENEMY CRUISE MISSILES", body: "Phalcon AWACS detecting 3x low-altitude contacts bearing 285, range 180km. Assessment: Babur GLCM. Engaging with Akash SAM battery. All assets in target area take cover.", channel: "SATCOM" as const },
  { id: "m13", timestamp: "2024-03-15T02:30:00Z", from: "DIPLO CELL", to: "STRATCOM", priority: "ROUTINE" as const, classification: "SECRET" as const, subject: "UN CEASEFIRE RESOLUTION TABLED", body: "UN Security Council has tabled a ceasefire resolution. China expected to abstain. Russia supportive. US position unclear. Assessment: 48-hour diplomatic window before potential international pressure escalates.", channel: "ENCRYPTED_DATA" as const },
  { id: "m14", timestamp: "2024-03-15T02:00:00Z", from: "LOG CMD", to: "ALL FOBS", priority: "ROUTINE" as const, classification: "UNCLASSIFIED" as const, subject: "WATER PURIFICATION UNITS DEPLOYED", body: "4x RO water purification units now operational at FOB Alpha, Bravo, Charlie, and Delta. Capacity: 10,000 liters/day each. Bottled water resupply can be redirected to ammunition transport.", channel: "RUNNER" as const },
  { id: "m15", timestamp: "2024-03-15T01:30:00Z", from: "SF OPS", to: "CORPS CMD", priority: "IMMEDIATE" as const, classification: "TOP_SECRET" as const, subject: "DEEP STRIKE TEAM IN POSITION", body: "Special Forces Team Alpha-6 has infiltrated to within 3km of target. Laser designators ready for precision strike. Awaiting authorization. Window: 0200-0400Z. After sunrise, extraction risk increases significantly.", channel: "SATCOM" as const }
];

export default function SimulationPage() {
  const [activeTab, setActiveTab] = useState<TabName>('BATTLEFIELD');

  return (
    <div className="min-h-screen bg-[#050508] font-mono">
      {/* Header */}
      <div className="p-8 pb-0">
        <div className="border-b border-slate-800 pb-6">
          <div className="text-red-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Operations Command</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            War Simulation Engine
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            Turn-based combat simulation with real-time force attrition, logistics modeling, and C2 communications.
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="px-8 pt-6">
        <div className="flex gap-1 border-b border-slate-800">
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${
                activeTab === tab
                  ? 'border-cyan-500 text-cyan-400 bg-cyan-950/10'
                  : 'border-transparent text-slate-600 hover:text-slate-400'
              }`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-8 overflow-y-auto">
        {activeTab === 'BATTLEFIELD' && (
          <div className="space-y-8">
            <SimulationEngine />
          </div>
        )}

        {activeTab === 'ORBAT' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            <OrderOfBattle orbat={indiaOrbat} />
            <OrderOfBattle orbat={pakistanOrbat} />
          </div>
        )}

        {activeTab === 'LOGISTICS' && (
          <LogisticsTracker logistics={logisticsData} />
        )}

        {activeTab === 'COMMS' && (
          <CommunicationsPanel messages={commsMessages} />
        )}
      </div>
    </div>
  );
}
