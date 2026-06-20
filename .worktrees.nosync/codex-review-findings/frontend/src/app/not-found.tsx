'use client';

import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden">
      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,255,65,0.03)_0px,rgba(0,255,65,0.03)_1px,transparent_1px,transparent_2px)]" />

      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.7)_100%)]" />

      <div className="relative z-10 text-center">
        <div className="text-7xl font-bold text-[#ff0040] mb-4 tracking-widest animate-pulse">
          404
        </div>
        <div className="text-2xl text-[#00ff41] mb-2 tracking-wider uppercase">
          SECTOR NOT FOUND
        </div>
        <div className="text-sm text-white/50 mb-8 max-w-lg mx-auto leading-relaxed">
          The requested intelligence briefing does not exist in our tactical database. This sector is either classified above your clearance level or has been deleted.
        </div>

        <div className="space-y-3">
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-[#00ff41]/10 border border-[#00ff41]/50 text-[#00ff41] hover:bg-[#00ff41]/20 transition-colors uppercase text-sm tracking-wider"
          >
            Return to Dashboard
          </Link>
          <div className="text-white/30 text-xs">
            ERROR CODE: SECTOR_NOT_FOUND | STATUS: INACTIVE
          </div>
        </div>
      </div>
    </div>
  );
}
