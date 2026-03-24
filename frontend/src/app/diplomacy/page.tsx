'use client'

import React from 'react';
import { DiplomacyPanel, Relationship } from '@/components/DiplomacyPanel';
import { EscalationLadder } from '@/components/EscalationLadder';

const relationships: Relationship[] = [
  {
    country_a: 'USA', country_b: 'CHN', relationship: 'rival', trade_volume_usd_billions: 664, diplomatic_channels: 'limited', treaties: ['WTO', 'Paris Agreement'],
    recent_events: [{ date: '2023-11-15', event: 'San Francisco Summit', impact: 'positive' }, { date: '2024-01-10', event: 'Trade Restrictions on Chips', impact: 'negative' }]
  },
  {
    country_a: 'USA', country_b: 'RUS', relationship: 'hostile', trade_volume_usd_billions: 5, diplomatic_channels: 'frozen', treaties: ['New START (Suspended)'],
    recent_events: [{ date: '2024-02-15', event: 'Intelligence Asset Seizure', impact: 'negative' }]
  },
  {
    country_a: 'IND', country_b: 'PAK', relationship: 'at_war', trade_volume_usd_billions: 0.5, diplomatic_channels: 'severed', treaties: ['Indus Waters Treaty'],
    recent_events: [{ date: '2024-03-01', event: 'LoC Incursion Event', impact: 'negative' }]
  },
  {
    country_a: 'IND', country_b: 'CHN', relationship: 'hostile', trade_volume_usd_billions: 118, diplomatic_channels: 'limited', treaties: ['Border Peace & Tranquility'],
    recent_events: [{ date: '2023-12-10', event: 'Galwan Buffer Expansion', impact: 'negative' }]
  },
  {
    country_a: 'USA', country_b: 'IND', relationship: 'friendly', trade_volume_usd_billions: 190, diplomatic_channels: 'open', treaties: ['iCET', 'QUAD'],
    recent_events: [{ date: '2024-01-26', event: 'State Visit Defense Deal', impact: 'positive' }]
  },
  {
    country_a: 'ISR', country_b: 'IRN', relationship: 'at_war', trade_volume_usd_billions: 0, diplomatic_channels: 'severed', treaties: ['None'],
    recent_events: [{ date: '2024-04-01', event: 'Regional Proxy Escalation', impact: 'negative' }]
  },
  {
    country_a: 'USA', country_b: 'ISR', relationship: 'allied', trade_volume_usd_billions: 50, diplomatic_channels: 'open', treaties: ['FMF Agreement', '10-Year MoU'],
    recent_events: [{ date: '2024-04-10', event: 'Strategic Aid Package', impact: 'positive' }]
  },
  {
    country_a: 'RUS', country_b: 'CHN', relationship: 'friendly', trade_volume_usd_billions: 240, diplomatic_channels: 'open', treaties: ['Comprehensive Strategic Partnership'],
    recent_events: [{ date: '2024-03-20', event: 'Joint Arctic Exercises', impact: 'positive' }]
  },
  {
    country_a: 'KOR', country_b: 'PRK', relationship: 'at_war', trade_volume_usd_billions: 0, diplomatic_channels: 'frozen', treaties: ['1953 Armistice'],
    recent_events: [{ date: '2024-01-05', event: 'Artillery Drill Near NLL', impact: 'negative' }]
  },
  {
    country_a: 'JPN', country_b: 'CHN', relationship: 'rival', trade_volume_usd_billions: 350, diplomatic_channels: 'limited', treaties: ['Treaty of Peace and Friendship'],
    recent_events: [{ date: '2024-02-12', event: 'Senkaku Air Scramble', impact: 'negative' }]
  },
  {
     country_a: 'USA', country_b: 'JPN', relationship: 'allied', trade_volume_usd_billions: 220, diplomatic_channels: 'open', treaties: ['Security Treaty', 'IPEF'],
     recent_events: [{ date: '2024-04-10', event: 'Command Restructuring', impact: 'positive' }]
  },
  {
     country_a: 'USA', country_b: 'GBR', relationship: 'allied', trade_volume_usd_billions: 150, diplomatic_channels: 'open', treaties: ['AUKUS', 'Special Relationship'],
     recent_events: [{ date: '2024-03-15', event: 'Joint Strike Exercise', impact: 'positive' }]
  },
  {
     country_a: 'FRA', country_b: 'DEU', relationship: 'allied', trade_volume_usd_billions: 180, diplomatic_channels: 'open', treaties: ['Avis de Paris', 'EU Treaties'],
     recent_events: [{ date: '2024-02-28', event: 'Joint Defense Procurement Fund', impact: 'neutral' }]
  },
  {
     country_a: 'TUR', country_b: 'GRE', relationship: 'rival', trade_volume_usd_billions: 6, diplomatic_channels: 'limited', treaties: ['NATO Partnership'],
     recent_events: [{ date: '2023-12-07', event: 'Athens Declaration', impact: 'positive' }]
  },
  {
     country_a: 'SAU', country_b: 'IRN', relationship: 'hostile', trade_volume_usd_billions: 0, diplomatic_channels: 'limited', treaties: ['Rapprochement Deal'],
     recent_events: [{ date: '2023-03-10', event: 'Beijing Mediated Normalization', impact: 'positive' }]
  },
  {
     country_a: 'TWN', country_b: 'CHN', relationship: 'at_war', trade_volume_usd_billions: 200, diplomatic_channels: 'severed', treaties: ['ECFA'],
     recent_events: [{ date: '2024-01-13', event: 'National Election Counter-Measures', impact: 'negative' }]
  },
  {
     country_a: 'AUS', country_b: 'CHN', relationship: 'neutral', trade_volume_usd_billions: 300, diplomatic_channels: 'open', treaties: ['ChAFTA'],
     recent_events: [{ date: '2024-03-20', event: 'Wine Tariff Removals', impact: 'positive' }]
  },
  {
     country_a: 'USA', country_b: 'SAU', relationship: 'friendly', trade_volume_usd_billions: 40, diplomatic_channels: 'open', treaties: ['Defense Cooperation'],
     recent_events: [{ date: '2024-02-05', event: 'Security Guarantee Talks', impact: 'neutral' }]
  },
  {
     country_a: 'FRA', country_b: 'GBR', relationship: 'allied', trade_volume_usd_billions: 100, diplomatic_channels: 'open', treaties: ['Lancaster House Treaties'],
     recent_events: [{ date: '2024-04-08', event: 'Entente Cordiale Anniversary', impact: 'positive' }]
  },
  {
     country_a: 'USA', country_b: 'KOR', relationship: 'allied', trade_volume_usd_billions: 185, diplomatic_channels: 'open', treaties: ['Mutual Defense Treaty'],
     recent_events: [{ date: '2023-04-26', event: 'Washington Declaration', impact: 'positive' }]
  }
];

export default function DiplomacyPage() {
  const alliedCount = relationships.filter(r => r.relationship === 'allied').length;
  const hostileCount = relationships.filter(r => r.relationship === 'hostile' || r.relationship === 'at_war').length;
  const frozenCount = relationships.filter(r => r.diplomatic_channels === 'frozen' || r.diplomatic_channels === 'severed').length;

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-8 font-mono">
      <div className="border-b border-slate-800 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="text-cyan-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Global Coordination</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Diplomatic Relations
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            Monitoring bilateral strategic frameworks, trade interdependencies, and diplomatic friction points.
          </p>
        </div>

        {/* Global Diplomacy HUD */}
        <div className="flex gap-8 bg-slate-900/40 p-6 border border-slate-800 rounded-lg shadow-inner">
          <StatMini label="Allied Pairs" value={alliedCount.toString()} color="text-green-500" />
          <StatMini label="Hostile / At War" value={hostileCount.toString()} color="text-red-500" />
          <StatMini label="Severed Channels" value={frozenCount.toString()} color="text-orange-500" />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
           <DiplomacyPanel relations={relationships} />
        </div>

        <div className="space-y-6">
          <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
            <span className="w-1 h-3 bg-red-500" /> Current Escalation Ladder
          </h3>
          <div className="p-4 bg-slate-900/20 border border-slate-800 rounded">
            <EscalationLadder levels={[]} currentLevel={3} />
          </div>
        </div>
      </div>
    </div>
  );
}

const StatMini: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <div className="flex flex-col">
    <span className="text-[10px] text-slate-500 uppercase font-black mb-1">{label}</span>
    <span className={`text-2xl font-black ${color}`}>{value}</span>
  </div>
);
