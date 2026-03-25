import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center font-mono relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#00ff41 1px, transparent 1px), linear-gradient(90deg, #00ff41 1px, transparent 1px)',
          backgroundSize: '50px 50px',
        }}
      />
      <div className="absolute top-6 left-6 w-12 h-12 border-t-2 border-l-2 border-[#ff0040]/30" />
      <div className="absolute top-6 right-6 w-12 h-12 border-t-2 border-r-2 border-[#ff0040]/30" />
      <div className="absolute bottom-6 left-6 w-12 h-12 border-b-2 border-l-2 border-[#ff0040]/30" />
      <div className="absolute bottom-6 right-6 w-12 h-12 border-b-2 border-r-2 border-[#ff0040]/30" />

      <div className="relative text-center space-y-8 max-w-lg px-8">
        <div>
          <div className="text-[120px] font-black text-[#ff0040]/10 leading-none select-none">404</div>
          <div className="text-xs text-[#ff0040] tracking-[0.5em] uppercase font-bold -mt-6">
            Sector Uncharted
          </div>
        </div>

        <div className="space-y-3 border border-[#ff0040]/20 bg-[#ff0040]/5 p-6">
          <div className="flex items-center justify-center gap-3">
            <div className="w-8 h-[1px] bg-[#ff0040]/30" />
            <span className="text-[10px] text-[#ff0040]/60 tracking-[0.3em] uppercase">Warning</span>
            <div className="w-8 h-[1px] bg-[#ff0040]/30" />
          </div>
          <h2 className="text-lg text-white/80 font-bold uppercase tracking-wider">Target Not Found</h2>
          <p className="text-sm text-white/30 leading-relaxed">
            The requested coordinates do not match any known sector in the operational theater. Verify
            your navigation parameters and retry.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-black/40 border border-white/5 p-3">
            <div className="text-[8px] text-white/20 tracking-widest uppercase mb-1">Scan Result</div>
            <div className="text-sm text-[#ff0040] font-bold">NEGATIVE</div>
          </div>
          <div className="bg-black/40 border border-white/5 p-3">
            <div className="text-[8px] text-white/20 tracking-widest uppercase mb-1">Grid Ref</div>
            <div className="text-sm text-[#ffbf00] font-bold">NULL</div>
          </div>
          <div className="bg-black/40 border border-white/5 p-3">
            <div className="text-[8px] text-white/20 tracking-widest uppercase mb-1">Threat Level</div>
            <div className="text-sm text-[#00ff41] font-bold">NONE</div>
          </div>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-3 px-6 py-3 bg-[#00ff41]/10 border border-[#00ff41]/30 text-[#00ff41] text-sm font-bold uppercase tracking-widest hover:bg-[#00ff41]/20 transition-colors"
        >
          <span>&#8592;</span>
          <span>Return to Command Center</span>
        </Link>

        <div className="text-[8px] text-white/10 tracking-[0.5em] uppercase">
          KshetraNetra Navigation System
        </div>
      </div>
    </div>
  );
}
