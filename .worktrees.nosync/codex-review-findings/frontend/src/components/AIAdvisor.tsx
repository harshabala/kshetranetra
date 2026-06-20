'use client'

import React, { useState, useRef, useEffect } from 'react';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: string;
}

const RESPONSES = [
  "Analyzing force disposition in the Northern Theater. Russian mechanized infantry units show high readiness but strained supply lines.",
  "Escalation risk is currently at Level 4 (Mobilization). Diplomacy status is critical. Recommend opening back-channel communication.",
  "Logistics assessment: Ukrainian logistics hubs are vulnerable to long-range strike capabilities. Mobile air defense deployment is advised.",
  "Historical parallel: The current buildup in the Suwalki Gap mirrors the 1980s Cold War 'Reforger' exercises. Expect high-intensity reconnaissance.",
  "Naval force balance in the South China Sea favors Side A's carrier strike groups, but Side B's land-based A2/AD systems provide a 'No-Go' zone.",
  "Strategic recommendation: Prioritize cyber-defense of national electrical grids before any kinetic escalation.",
  "Combat power ratio is currently 1.4:1 in favor of the defender. Offensive maneuvers at this ratio are high-risk with projected 20% casualty rates.",
  "Intelligence indicates localized unrest in occupied regions. Guerilla warfare potential is high if conventional front lines stagnate.",
  "Space domain: Multi-constellation satellite coverage is currently providing real-time target tracking for both sides. Hidden movement is nearly impossible.",
  "Economic warfare impact: Sanctions on technology sectors are beginning to degrade the adversary's precision-guided munition production."
];

export const AIAdvisor = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      text: "STRATEGIC ADVISOR AI — I analyze military scenarios and provide strategic recommendations based on historical precedents and force balance calculations.",
      sender: 'ai',
      timestamp: new Date().getHours().toString().padStart(2, '0') + new Date().getMinutes().toString().padStart(2, '0')
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date().getHours().toString().padStart(2, '0') + new Date().getMinutes().toString().padStart(2, '0')
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: RESPONSES[Math.floor(Math.random() * RESPONSES.length)],
        sender: 'ai',
        timestamp: new Date().getHours().toString().padStart(2, '0') + new Date().getMinutes().toString().padStart(2, '0')
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1500);
  };

  const clearChat = () => setMessages(messages.slice(0, 1));
  
  const exportLog = () => {
    const log = messages.map(m => `[${m.timestamp}] ${m.sender.toUpperCase()}: ${m.text}`).join('\n');
    const blob = new Blob([log], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'strategic-log.txt';
    a.click();
  };

  return (
    <div className="flex flex-col h-[500px] w-full bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono shadow-xl relative">
      {/* Header */}
      <div className="p-3 bg-slate-900/80 border-b border-slate-800 flex justify-between items-center whitespace-nowrap overflow-x-auto z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-black text-slate-300 tracking-[0.2em] uppercase">Advisor Link: Active</span>
        </div>
        <div className="flex gap-2">
          <button onClick={exportLog} className="text-[9px] px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 uppercase transition-colors">Export Log</button>
          <button onClick={clearChat} className="text-[9px] px-2 py-1 bg-red-950/20 hover:bg-red-900/50 text-red-500 border border-red-900/40 uppercase transition-colors">Clear</button>
        </div>
      </div>

      {/* Messages Window */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide bg-[radial-gradient(circle_at_bottom,_#111827_0%,_transparent_50%)]">
        {messages.map(m => (
          <div key={m.id} className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`
              max-w-[85%] px-4 py-2 rounded text-xs leading-relaxed
              ${m.sender === 'user' ? 'bg-blue-600/20 text-blue-100 border border-blue-900/50' : 'bg-slate-900/80 text-emerald-100 border border-slate-800'}
            `}>
              <div className="flex justify-between items-center gap-4 mb-1">
                <span className={`text-[8px] font-black uppercase tracking-widest ${m.sender === 'user' ? 'text-blue-500' : 'text-emerald-500'}`}>
                  {m.sender === 'user' ? 'Command' : 'Advisor'}
                </span>
                <span className="text-[8px] text-slate-600">{m.timestamp}Z</span>
              </div>
              {m.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex flex-col items-start px-4 italic text-[10px] text-emerald-600 gap-1">
            <span>Advisor processing tactical stream...</span>
            <div className="flex gap-1 mt-1">
              <div className="w-1.5 h-1.5 bg-emerald-700 rounded-full animate-bounce" />
              <div className="w-1.5 h-1.5 bg-emerald-700 rounded-full animate-bounce [animation-delay:0.2s]" />
              <div className="w-1.5 h-1.5 bg-emerald-700 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-slate-900/50 border-t border-slate-800 flex gap-2 z-10 shrink-0">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="SEND INQUIRY TO ADVISOR..."
          className="flex-1 bg-slate-950 border border-slate-800 px-4 py-2 rounded text-xs outline-none focus:border-red-500 text-emerald-500 placeholder:text-slate-700 uppercase"
        />
        <button 
          onClick={handleSend}
          className="px-4 py-2 bg-slate-950 border border-slate-800 text-emerald-500 hover:bg-slate-800 hover:border-emerald-500 transition-all font-black"
        >
          <span className="text-[10px] uppercase">Send</span>
        </button>
      </div>

      {/* Scratched Overlay Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
    </div>
  );
};
