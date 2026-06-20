import DashboardOverview from '@/components/DashboardOverview';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <div className="max-w-7xl mx-auto px-8 py-12 space-y-12">
        <header className="flex justify-between items-end border-b border-white/10 pb-6">
          <div className="space-y-2">
            <h1 className="text-6xl font-black italic tracking-tighter uppercase leading-none">
              Kshetra<span className="text-[#00ff41]">Netra</span>
            </h1>
            <div className="flex items-center gap-4 text-[#00ff41] font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
              <span>Geopolitical Simulation Platform</span>
              <span className="w-1.5 h-1.5 bg-[#00ff41] rounded-full animate-pulse" />
              <span>Ver 2.4.0_STABLE</span>
            </div>
          </div>
          <div className="text-right font-mono space-y-1">
            <div className="text-[10px] text-white/40 uppercase tracking-widest leading-none font-bold">System Time</div>
            <div className="text-2xl font-black tracking-tighter italic">{new Date().toISOString().split('T')[0]} // {new Date().toISOString().split('T')[1].slice(0, 8)}</div>
          </div>
        </header>

        <DashboardOverview />

        <footer className="pt-12 border-t border-white/5 flex justify-between items-center text-[9px] text-white/20 uppercase font-bold tracking-widest font-mono">
          <div>Strategic Asset Distribution Network // Encryption: AES-256-GCM</div>
          <div className="flex gap-8">
            <span className="hover:text-white/40 cursor-pointer">Security Protocol 9</span>
            <span className="hover:text-white/40 cursor-pointer">Access Logs</span>
            <span className="hover:text-white/40 cursor-pointer text-[#ff0040]">Emergency Override</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
