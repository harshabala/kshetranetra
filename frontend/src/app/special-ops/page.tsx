'use client';

import React, { useMemo } from 'react';
import SpecialOperations from '@/components/SpecialOperations';

const SOF_UNITS = [
  { name: "1st SFOD-D (Delta Force)", country: "USA", branch: "US Army", established: 1977, personnel_est: "~1,000", specializations: ["CT", "HVT", "DA", "hostage rescue"], notable_operations: [{ name: "Operation Acid Gambit", year: 1989, location: "Panama", outcome: "Success" }, { name: "Battle of Mogadishu", year: 1993, location: "Somalia", outcome: "Partial Success" }, { name: "Abu Bakr al-Baghdadi raid", year: 2019, location: "Syria", outcome: "Success" }], equipment: ["HK416", "M4A1 SOPMOD", "Glock 19", "MP7A1", "M110 SASS", "GMV", "MH-6 Little Bird"], motto: "Surprise, Speed, and Violence of Action", selection_rate_pct: 5 },
  { name: "DEVGRU (SEAL Team Six)", country: "USA", branch: "US Navy", established: 1980, personnel_est: "~300", specializations: ["CT", "HVT", "DA", "maritime", "hostage rescue"], notable_operations: [{ name: "Op Neptune Spear (Bin Laden)", year: 2011, location: "Pakistan", outcome: "Success" }, { name: "Maersk Alabama rescue", year: 2009, location: "Indian Ocean", outcome: "Success" }], equipment: ["HK416", "SIG P226", "Mk 13 Sniper", "SDV Mk 8"], motto: "The Only Easy Day Was Yesterday", selection_rate_pct: 10 },
  { name: "Green Berets (5th SFG)", country: "USA", branch: "US Army", established: 1952, personnel_est: "~7,000", specializations: ["UW", "COIN", "SR", "DA"], notable_operations: [{ name: "Horse Soldiers Afghanistan", year: 2001, location: "Afghanistan", outcome: "Success" }, { name: "Syria Train & Advise", year: 2015, location: "Syria", outcome: "Partial Success" }], equipment: ["M4A1 SOPMOD II", "Javelin ATGM", "GMV 1.1"], motto: "De Oppresso Liber", selection_rate_pct: 30 },
  { name: "75th Ranger Regiment", country: "USA", branch: "US Army", established: 1974, personnel_est: "~3,600", specializations: ["DA", "SR", "HVT"], notable_operations: [{ name: "Operation Urgent Fury", year: 1983, location: "Grenada", outcome: "Success" }, { name: "Haditha Dam seizure", year: 2003, location: "Iraq", outcome: "Success" }], equipment: ["M4A1", "M240B", "Carl Gustaf 84mm"], motto: "Rangers Lead the Way", selection_rate_pct: 40 },
  { name: "MARSOC Raiders", country: "USA", branch: "US Marines", established: 2006, personnel_est: "~2,700", specializations: ["DA", "SR", "COIN", "UW"], notable_operations: [{ name: "Afghanistan Village Stability", year: 2010, location: "Afghanistan", outcome: "Partial Success" }], equipment: ["M4A1 CQBR", "M27 IAR", "Barrett M82A1"], motto: "Spiritus Invictus", selection_rate_pct: 25 },
  { name: "Spetsnaz GRU", country: "RUS", branch: "GRU", established: 1950, personnel_est: "~15,000", specializations: ["DA", "SR", "UW", "HVT"], notable_operations: [{ name: "Amin Palace storm", year: 1979, location: "Kabul", outcome: "Success" }, { name: "Crimea 'little green men'", year: 2014, location: "Crimea", outcome: "Success" }], equipment: ["AK-12", "AS Val", "VSS Vintorez", "Kornet ATGM"], motto: "Any mission, any time, any place", selection_rate_pct: 15 },
  { name: "Alpha Group (FSB)", country: "RUS", branch: "FSB", established: 1974, personnel_est: "~700", specializations: ["CT", "hostage rescue", "HVT"], notable_operations: [{ name: "Moscow Theater siege", year: 2002, location: "Moscow", outcome: "Partial Success" }, { name: "Beslan school siege", year: 2004, location: "North Ossetia", outcome: "Partial Success" }], equipment: ["AK-105", "PP-2000", "OSV-96 Sniper"], motto: "Praemisso Milite", selection_rate_pct: 8 },
  { name: "Vympel (FSB)", country: "RUS", branch: "FSB", established: 1981, personnel_est: "~500", specializations: ["CT", "DA", "UW"], notable_operations: [{ name: "Nuclear facility security ops", year: 2003, location: "Russia", outcome: "Success" }], equipment: ["AK-12", "GM-94", "SVD"], motto: "Protect the Vital Assets", selection_rate_pct: 7 },
  { name: "22 SAS Regiment", country: "GBR", branch: "British Army", established: 1941, personnel_est: "~500", specializations: ["CT", "DA", "SR", "hostage rescue", "UW"], notable_operations: [{ name: "Iranian Embassy Siege", year: 1980, location: "London", outcome: "Success" }, { name: "Op Barras (Sierra Leone)", year: 2000, location: "Sierra Leone", outcome: "Success" }], equipment: ["C8 SFW", "HK MP5", "L115A3", "Glock 17"], motto: "Who Dares Wins", selection_rate_pct: 10 },
  { name: "Special Boat Service (SBS)", country: "GBR", branch: "Royal Navy", established: 1940, personnel_est: "~250", specializations: ["maritime", "CT", "DA", "SR"], notable_operations: [{ name: "Falklands beach recon", year: 1982, location: "Falklands", outcome: "Success" }, { name: "Iraq oil platform seizure", year: 2003, location: "Persian Gulf", outcome: "Success" }], equipment: ["C8 CQB", "L115A3", "Zodiac CRRC", "Rebreather"], motto: "By Strength and Guile", selection_rate_pct: 12 },
  { name: "MARCOS", country: "IND", branch: "Indian Navy", established: 1987, personnel_est: "~2,000", specializations: ["maritime", "CT", "DA", "SR"], notable_operations: [{ name: "Op Cactus (Maldives)", year: 1988, location: "Maldives", outcome: "Success" }, { name: "Mumbai 26/11", year: 2008, location: "Mumbai", outcome: "Success" }], equipment: ["SIG 716G2", "Tavor TAR-21", "Barrett M82", "SDV"], motto: "The Few, The Fearless", selection_rate_pct: 15 },
  { name: "Para (Special Forces)", country: "IND", branch: "Indian Army", established: 1966, personnel_est: "~9,000", specializations: ["DA", "SR", "COIN", "UW", "CT"], notable_operations: [{ name: "Surgical Strikes LoC", year: 2016, location: "Kashmir", outcome: "Success" }, { name: "Op Meghdoot (Siachen)", year: 1984, location: "Siachen", outcome: "Success" }, { name: "Op Vijay (Kargil)", year: 1999, location: "Kargil", outcome: "Success" }], equipment: ["SIG 716", "Tavor", "AK-203", "Karl Gustaf"], motto: "Balidaan Parmo Dharma", selection_rate_pct: 20 },
  { name: "NSG (Black Cats)", country: "IND", branch: "MHA", established: 1984, personnel_est: "~7,500", specializations: ["CT", "hostage rescue", "HVT"], notable_operations: [{ name: "Op Black Thunder", year: 1988, location: "Amritsar", outcome: "Success" }, { name: "Mumbai 26/11", year: 2008, location: "Mumbai", outcome: "Success" }], equipment: ["HK MP5A3", "SIG 552", "Glock 17", "PSG-1"], motto: "Sarvatra Sarvottam Suraksha", selection_rate_pct: null },
  { name: "COBRA (CoBRA)", country: "IND", branch: "CRPF", established: 2009, personnel_est: "~3,000", specializations: ["COIN", "DA"], notable_operations: [{ name: "Op Green Hunt", year: 2009, location: "Chhattisgarh", outcome: "Partial Success" }], equipment: ["INSAS 5.56mm", "AK-47", "UBGL", "MPV"], motto: "Commando Battalion for Resolute Action", selection_rate_pct: null },
  { name: "SSG (Pakistan)", country: "PAK", branch: "Pakistan Army", established: 1956, personnel_est: "~5,000", specializations: ["DA", "CT", "SR", "UW"], notable_operations: [{ name: "Op Zarb-e-Azb", year: 2014, location: "Waziristan", outcome: "Success" }, { name: "Lal Masjid siege", year: 2007, location: "Islamabad", outcome: "Success" }], equipment: ["M4A1", "HK MP5", "Barrett M82A1", "Steyr SSG 69"], motto: "Allah is the Greatest", selection_rate_pct: null },
  { name: "Sayeret Matkal", country: "ISR", branch: "IDF General Staff", established: 1957, personnel_est: "~300", specializations: ["CT", "HVT", "DA", "SR", "hostage rescue"], notable_operations: [{ name: "Op Entebbe", year: 1976, location: "Uganda", outcome: "Success" }, { name: "Op Spring of Youth", year: 1973, location: "Beirut", outcome: "Success" }], equipment: ["Micro Tavor X95", "SR-25", "Glock 17", "Corner Shot", "Spike ATGM"], motto: "Who Dares Wins", selection_rate_pct: 6 },
  { name: "Shayetet 13", country: "ISR", branch: "Israeli Navy", established: 1949, personnel_est: "~300", specializations: ["maritime", "CT", "DA", "SR"], notable_operations: [{ name: "Green Island raid", year: 1969, location: "Gulf of Suez", outcome: "Success" }, { name: "Karine A seizure", year: 2002, location: "Red Sea", outcome: "Success" }], equipment: ["Micro Tavor", "SIG P226 Navy", "Zodiac CRRC", "Rebreather", "SDV"], motto: "Swift as an Eagle, Brave as a Lion", selection_rate_pct: 7 },
  { name: "1er RPIMa (DGSE)", country: "FRA", branch: "French Army / DGSE", established: 1940, personnel_est: "~1,000", specializations: ["DA", "SR", "UW", "HVT"], notable_operations: [{ name: "Op Serval (Mali)", year: 2013, location: "Mali", outcome: "Success" }, { name: "Op Barkhane", year: 2014, location: "Sahel", outcome: "Partial Success" }], equipment: ["HK416F", "FN Minimi", "PGM Hecate II", "VAB"], motto: "Qui ose gagne", selection_rate_pct: 10 },
  { name: "GIGN", country: "FRA", branch: "Gendarmerie", established: 1974, personnel_est: "~400", specializations: ["CT", "hostage rescue", "HVT"], notable_operations: [{ name: "Air France 8969 rescue", year: 1994, location: "Marseille", outcome: "Success" }, { name: "Bataclan response", year: 2015, location: "Paris", outcome: "Success" }], equipment: ["HK416", "FN P90", "PGM 338", "Sherpa APC"], motto: "S'engager pour la vie", selection_rate_pct: 8 },
  { name: "SASR", country: "AUS", branch: "Australian Army", established: 1957, personnel_est: "~300", specializations: ["DA", "SR", "CT", "UW"], notable_operations: [{ name: "Op Anaconda", year: 2002, location: "Afghanistan", outcome: "Success" }, { name: "East Timor", year: 1999, location: "East Timor", outcome: "Success" }], equipment: ["M4A5", "HK416", "SR-25", "F89 Minimi"], motto: "Who Dares Wins", selection_rate_pct: 15 },
];

export default function SpecialOpsPage() {
  const totalUnits = SOF_UNITS.length;
  const oldestUnit = useMemo(() => SOF_UNITS.reduce((o, u) => u.established < o.established ? u : o, SOF_UNITS[0]), []);
  const specCounts = useMemo(() => {
    const c: Record<string, number> = {};
    SOF_UNITS.forEach((u) => u.specializations.forEach((s) => c[s] = (c[s] || 0) + 1));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, []);

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#00ff41', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        SPECIAL OPERATIONS FORCES
      </h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>
        Elite military units from around the world — capabilities, operations, and equipment
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 32 }}>
        <div style={{ background: '#111', border: '1px solid #00330044', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>UNITS TRACKED</div>
          <div style={{ color: '#00ff41', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{totalUnits}</div>
        </div>
        <div style={{ background: '#111', border: '1px solid #00330044', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>OLDEST UNIT</div>
          <div style={{ color: '#ffbf00', fontSize: 14, fontWeight: 'bold', marginTop: 4 }}>{oldestUnit.name}</div>
          <div style={{ color: '#888', fontSize: 10 }}>Est. {oldestUnit.established}</div>
        </div>
        <div style={{ background: '#111', border: '1px solid #00330044', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>TOP SPECIALIZATION</div>
          <div style={{ color: '#00e5ff', fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>{specCounts[0]?.[0] || '-'}</div>
          <div style={{ color: '#888', fontSize: 10 }}>{specCounts[0]?.[1]} units</div>
        </div>
      </div>

      <SpecialOperations units={SOF_UNITS} />
    </div>
  );
}
