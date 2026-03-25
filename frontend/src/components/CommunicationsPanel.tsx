'use client'

import React, { useState } from 'react';

interface Message {
  id: string;
  timestamp: string;
  from: string;
  to: string;
  priority: 'FLASH' | 'IMMEDIATE' | 'PRIORITY' | 'ROUTINE';
  classification: 'UNCLASSIFIED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET';
  subject: string;
  body: string;
  channel: 'SATCOM' | 'HF_RADIO' | 'FIELD_PHONE' | 'RUNNER' | 'ENCRYPTED_DATA';
}

interface Props {
  messages: Message[];
}

const PRIORITY_COLORS: Record<string, string> = {
  FLASH: 'border-red-500 bg-red-950/30 text-red-400',
  IMMEDIATE: 'border-red-700 bg-red-950/15 text-red-400',
  PRIORITY: 'border-amber-600 bg-amber-950/15 text-amber-400',
  ROUTINE: 'border-green-800 bg-green-950/10 text-green-400'
};

const CLASS_COLORS: Record<string, string> = {
  UNCLASSIFIED: 'bg-green-900/40 text-green-400',
  CONFIDENTIAL: 'bg-blue-900/40 text-blue-400',
  SECRET: 'bg-red-900/40 text-red-400',
  TOP_SECRET: 'bg-amber-900/40 text-amber-300'
};

const CHANNEL_ICONS: Record<string, string> = {
  SATCOM: '📡',
  HF_RADIO: '📻',
  FIELD_PHONE: '☎️',
  RUNNER: '🏃',
  ENCRYPTED_DATA: '🔐'
};

export const CommunicationsPanel: React.FC<Props> = ({ messages }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({ priority: 'all', classification: 'all', channel: 'all' });

  const sorted = [...messages].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const filtered = sorted.filter(m => {
    if (filters.priority !== 'all' && m.priority !== filters.priority) return false;
    if (filters.classification !== 'all' && m.classification !== filters.classification) return false;
    if (filters.channel !== 'all' && m.channel !== filters.channel) return false;
    return true;
  });

  const unreadCount = messages.filter(m => !readIds.has(m.id)).length;

  const handleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
    setReadIds(prev => new Set(prev).add(id));
  };

  const activeChannels = new Set(messages.map(m => m.channel));

  return (
    <div className="w-full max-h-[500px] bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest">Signals Intelligence</span>
            <h2 className="text-lg font-black text-white uppercase tracking-tight">Communications Log</h2>
          </div>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 bg-red-600 text-white text-[9px] font-black rounded-full animate-pulse">{unreadCount} NEW</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[8px] text-slate-600 font-bold uppercase">Comms Status:</span>
          {Object.keys(CHANNEL_ICONS).map(ch => (
            <span key={ch} className={`text-sm ${activeChannels.has(ch as Message['channel']) ? 'opacity-100' : 'opacity-20'}`} title={ch}>
              {CHANNEL_ICONS[ch]}
            </span>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="p-3 bg-slate-900/10 border-b border-slate-800/50 flex gap-3 shrink-0 flex-wrap">
        <select value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}
          className="bg-slate-950 border border-slate-800 text-[9px] uppercase font-bold text-slate-400 px-2 py-1 rounded">
          <option value="all">ALL PRIORITY</option>
          {['FLASH', 'IMMEDIATE', 'PRIORITY', 'ROUTINE'].map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filters.classification} onChange={e => setFilters(f => ({ ...f, classification: e.target.value }))}
          className="bg-slate-950 border border-slate-800 text-[9px] uppercase font-bold text-slate-400 px-2 py-1 rounded">
          <option value="all">ALL CLASS</option>
          {['UNCLASSIFIED', 'CONFIDENTIAL', 'SECRET', 'TOP_SECRET'].map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filters.channel} onChange={e => setFilters(f => ({ ...f, channel: e.target.value }))}
          className="bg-slate-950 border border-slate-800 text-[9px] uppercase font-bold text-slate-400 px-2 py-1 rounded">
          <option value="all">ALL CHANNELS</option>
          {['SATCOM', 'HF_RADIO', 'FIELD_PHONE', 'RUNNER', 'ENCRYPTED_DATA'].map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.map(msg => (
          <div key={msg.id}
            onClick={() => handleExpand(msg.id)}
            className={`border-b border-slate-800/50 cursor-pointer transition-colors hover:bg-slate-900/30 ${!readIds.has(msg.id) ? 'bg-slate-900/15' : ''}`}
          >
            <div className="p-3 flex items-start gap-3">
              <div className={`w-1 self-stretch shrink-0 rounded-full ${msg.priority === 'FLASH' ? 'bg-red-500 animate-pulse' : msg.priority === 'IMMEDIATE' ? 'bg-red-600' : msg.priority === 'PRIORITY' ? 'bg-amber-500' : 'bg-green-600'}`} />
              <span className="text-lg shrink-0">{CHANNEL_ICONS[msg.channel]}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded ${CLASS_COLORS[msg.classification]}`}>{msg.classification.replace('_', ' ')}</span>
                  <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 border rounded ${PRIORITY_COLORS[msg.priority]}`}>{msg.priority}</span>
                </div>
                <div className="text-xs font-bold text-white truncate">{msg.subject}</div>
                <div className="text-[9px] text-slate-500 mt-0.5">
                  {msg.from} → {msg.to} | {msg.timestamp}
                </div>
              </div>
            </div>
            {expandedId === msg.id && (
              <div className="px-10 pb-4">
                <div className="p-3 bg-slate-900/40 border border-slate-800 rounded text-[10px] text-slate-400 leading-relaxed whitespace-pre-wrap">
                  {msg.body}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
