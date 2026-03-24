'use client'

import React from 'react';
import { GlobalBasesPanel } from '@/components/GlobalBasesPanel';

const globalBases = [
  {
    "name": "Diego Garcia",
    "country_code": "USA",
    "lat": -7.31,
    "lng": 72.41,
    "type": "joint",
    "branch": "US Navy / US Air Force",
    "units_stationed": ["Bomber Task Force", "Maritime Prepositioning Squadron Two"],
    "aircraft_capacity": 48,
    "ship_capacity": 20,
    "personnel": 3000,
    "status": "operational",
    "strategic_role": "Unsinkable aircraft carrier in the Indian Ocean; logistics hub for Middle East/Indo-Pacific ops.",
    "runway_length_m": 3600
  },
  {
    "name": "Ramstein Air Base",
    "country_code": "USA",
    "lat": 49.43,
    "lng": 7.60,
    "type": "air_base",
    "branch": "US Air Force / NATO",
    "units_stationed": ["86th Airlift Wing", "HQ Allied Air Command"],
    "aircraft_capacity": 60,
    "ship_capacity": null,
    "personnel": 15000,
    "status": "operational",
    "strategic_role": "Command center for US Air Forces in Europe/Africa; primary airlift hub.",
    "runway_length_m": 3200
  },
  {
    "name": "Yokosuka Naval Base",
    "country_code": "USA",
    "lat": 35.29,
    "lng": 139.67,
    "type": "naval_base",
    "branch": "US Navy / JMSDF",
    "units_stationed": ["US 7th Fleet", "USS Ronald Reagan (CVN-76) CVW"],
    "aircraft_capacity": null,
    "ship_capacity": 35,
    "personnel": 20000,
    "status": "operational",
    "strategic_role": "Forward-deployed HQ of the 7th Fleet; control of Western Pacific.",
    "runway_length_m": null
  },
  {
    "name": "Hainan (Yulin) Naval Base",
    "country_code": "CHN",
    "lat": 18.21,
    "lng": 109.52,
    "type": "naval_base",
    "branch": "PLAN",
    "units_stationed": ["South Sea Fleet", "Nuclear Submarine Flotilla"],
    "aircraft_capacity": null,
    "ship_capacity": 50,
    "personnel": 10000,
    "status": "expanding",
    "strategic_role": "Primary bastion for Chinese SSBNs; tunnel access to sea.",
    "runway_length_m": null
  },
  {
    "name": "Kaliningrad Naval Base",
    "country_code": "RUS",
    "lat": 54.64,
    "lng": 19.89,
    "type": "naval_base",
    "branch": "Russian Baltic Fleet",
    "units_stationed": ["Baltic Fleet Surface Group", "Marine Brigades"],
    "aircraft_capacity": null,
    "ship_capacity": 40,
    "personnel": 25000,
    "status": "operational",
    "strategic_role": "Enclave in NATO territory; A2/AD hub for the Baltic Sea.",
    "runway_length_m": null
  },
  {
    "name": "INS Kadamba (Karwar)",
    "country_code": "IND",
    "lat": 14.75,
    "lng": 74.13,
    "type": "naval_base",
    "branch": "Indian Navy",
    "units_stationed": ["Western Fleet", "INS Vikramaditya Carrier Group"],
    "aircraft_capacity": 30,
    "ship_capacity": 50,
    "personnel": 12000,
    "status": "expanding",
    "strategic_role": "Largest naval base East of Suez; primary blue-water asset hub for India.",
    "runway_length_m": 2500
  },
  {
    "name": "Al Udeid Air Base",
    "country_code": "USA",
    "lat": 25.12,
    "lng": 51.31,
    "type": "air_base",
    "branch": "USAF / Qatari Air Force",
    "units_stationed": ["CENTCOM Forward HQ", "379th Air Expeditionary Wing"],
    "aircraft_capacity": 100,
    "ship_capacity": null,
    "personnel": 10000,
    "status": "operational",
    "strategic_role": "Primary hub for US operations in the Middle East and Afghanistan.",
    "runway_length_m": 3750
  },
  {
    "name": "Guam (Andersen AFB)",
    "country_code": "USA",
    "lat": 13.58,
    "lng": 144.92,
    "type": "air_base",
    "branch": "US Air Force",
    "units_stationed": ["36th Wing", "Continuous Bomber Presence"],
    "aircraft_capacity": 80,
    "ship_capacity": null,
    "personnel": 8000,
    "status": "operational",
    "strategic_role": "Strategic projection in the Second Island Chain; B-52/B-1/B-2 hub.",
    "runway_length_m": 3400
  },
  {
    "name": "Camp Humphreys",
    "country_code": "USA",
    "lat": 36.96,
    "lng": 127.03,
    "type": "army_base",
    "branch": "US Army / Eighth Army",
    "units_stationed": ["HQ United States Forces Korea", "2nd Infantry Division"],
    "aircraft_capacity": 40,
    "ship_capacity": null,
    "personnel": 45000,
    "status": "operational",
    "strategic_role": "Largest overseas US base; ground force deterrent against North Korea.",
    "runway_length_m": 2500
  },
  {
    "name": "Thule Air Base",
    "country_code": "USA",
    "lat": 76.53,
    "lng": -68.70,
    "type": "space",
    "branch": "US Space Force",
    "units_stationed": ["21st Space Wing", "Ballistic Missile Early Warning System"],
    "aircraft_capacity": 10,
    "ship_capacity": null,
    "personnel": 600,
    "status": "operational",
    "strategic_role": "Northernmost base; critical for missile defense and space surveillance.",
    "runway_length_m": 3000
  }
];

export default function BasesPage() {
  const totalPersonnel = globalBases.reduce((a, b) => a + b.personnel, 0);
  const expandingCount = globalBases.filter(b => b.status === 'expanding').length;

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-8 font-mono">
      <div className="border-b border-slate-800 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="text-cyan-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Installation Registry</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Global Military Bases
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            Monitoring major military installations and forward-deployment hubs. Real-time personnel and capacity tracking.
          </p>
        </div>

        <div className="flex gap-8 bg-slate-900/40 p-6 border border-slate-800 rounded-lg shadow-inner">
           <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-black mb-1">Total Force Presence</span>
              <span className="text-2xl font-black text-cyan-500 italic tracking-tighter">{(totalPersonnel / 1000).toFixed(1)}K</span>
           </div>
           <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-black mb-1">Active Expansions</span>
              <span className="text-2xl font-black text-white italic tracking-tighter">{expandingCount} SITES</span>
           </div>
        </div>
      </div>

      <div className="h-[calc(100vh-250px)]">
         <GlobalBasesPanel bases={globalBases as any} />
      </div>
    </div>
  );
}
