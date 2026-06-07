"use client";

import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  SVG Silhouettes — military blueprint style                        */
/* ------------------------------------------------------------------ */

const SILHOUETTES: Record<string, React.ReactNode> = {
  tank: (
    <svg viewBox="0 0 200 100" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Hull */}
      <path d="M30 55 L45 40 L155 40 L170 55 L170 65 L30 65 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Turret */}
      <rect x="75" y="28" width="55" height="14" rx="2" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Gun barrel */}
      <line x1="130" y1="35" x2="185" y2="30" stroke="#00ff41" strokeWidth="2" />
      {/* Track bottom */}
      <path d="M25 68 L25 78 Q25 82 30 82 L170 82 Q175 82 175 78 L175 68" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Track wheels */}
      <circle cx="45" cy="75" r="6" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="70" cy="75" r="6" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="95" cy="75" r="6" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="120" cy="75" r="6" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="145" cy="75" r="6" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Crosshair marks */}
      <line x1="95" y1="15" x2="95" y2="22" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" />
      <line x1="105" y1="15" x2="105" y2="22" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" />
    </svg>
  ),
  fighter: (
    <svg viewBox="0 0 200 120" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Fuselage — top view */}
      <path d="M100 5 L105 20 L108 50 L115 55 L108 60 L106 90 L112 105 L108 108 L100 95 L92 108 L88 105 L94 90 L92 60 L85 55 L92 50 L95 20 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Wings */}
      <path d="M92 50 L40 70 L38 68 L42 62 L88 48" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      <path d="M108 50 L160 70 L162 68 L158 62 L112 48" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Tail fins */}
      <path d="M94 90 L78 102 L80 98 L92 88" fill="none" stroke="#00ff41" strokeWidth="1" />
      <path d="M106 90 L122 102 L120 98 L108 88" fill="none" stroke="#00ff41" strokeWidth="1" />
      {/* Canopy */}
      <ellipse cx="100" cy="28" rx="3" ry="8" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.7" />
      {/* Engine intakes */}
      <circle cx="96" cy="55" r="2" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      <circle cx="104" cy="55" r="2" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
    </svg>
  ),
  ship: (
    <svg viewBox="0 0 220 100" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Hull */}
      <path d="M15 60 L30 45 L190 45 L205 55 L200 65 Q180 75 100 75 Q20 75 15 65 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Superstructure */}
      <rect x="60" y="30" width="80" height="16" rx="1" fill="none" stroke="#00ff41" strokeWidth="1.2" />
      <rect x="75" y="20" width="50" height="12" rx="1" fill="none" stroke="#00ff41" strokeWidth="1" />
      {/* Bridge */}
      <rect x="90" y="13" width="20" height="8" rx="1" fill="none" stroke="#00ff41" strokeWidth="1" />
      {/* Mast */}
      <line x1="100" y1="13" x2="100" y2="5" stroke="#00ff41" strokeWidth="1" />
      <line x1="96" y1="7" x2="104" y2="7" stroke="#00ff41" strokeWidth="0.8" />
      {/* Gun turrets */}
      <circle cx="45" cy="44" r="4" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.7" />
      <line x1="45" y1="44" x2="35" y2="40" stroke="#00ff41" strokeWidth="1.2" opacity="0.7" />
      <circle cx="170" cy="44" r="4" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.7" />
      <line x1="170" y1="44" x2="180" y2="40" stroke="#00ff41" strokeWidth="1.2" opacity="0.7" />
      {/* Waterline */}
      <path d="M10 68 Q50 72 100 72 Q150 72 210 68" fill="none" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" strokeDasharray="4 3" />
    </svg>
  ),
  submarine: (
    <svg viewBox="0 0 220 90" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Hull */}
      <path d="M25 50 Q25 35 50 32 L170 32 Q200 35 200 50 Q200 65 170 68 L50 68 Q25 65 25 50 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Sail / Conning tower */}
      <path d="M90 32 L90 18 L120 18 L120 32" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      <rect x="93" y="20" width="8" height="5" rx="1" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.6" />
      {/* Periscope */}
      <line x1="110" y1="18" x2="110" y2="10" stroke="#00ff41" strokeWidth="1" />
      <line x1="108" y1="10" x2="112" y2="10" stroke="#00ff41" strokeWidth="1" />
      {/* Propeller */}
      <circle cx="205" cy="50" r="3" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      <path d="M205 43 Q208 47 205 50 Q202 47 205 43 M205 50 Q208 53 205 57 Q202 53 205 50" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      {/* Torpedo tubes */}
      <line x1="25" y1="45" x2="15" y2="44" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      <line x1="25" y1="50" x2="15" y2="50" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      <line x1="25" y1="55" x2="15" y2="56" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
      {/* Dive planes */}
      <line x1="40" y1="38" x2="30" y2="35" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <line x1="40" y1="62" x2="30" y2="65" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
    </svg>
  ),
  helicopter: (
    <svg viewBox="0 0 200 110" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Main rotor mast */}
      <line x1="85" y1="38" x2="85" y2="15" stroke="#00ff41" strokeWidth="1.2" />
      {/* Main rotor blades */}
      <line x1="20" y1="15" x2="150" y2="15" stroke="#00ff41" strokeWidth="1.5" opacity="0.7" />
      <ellipse cx="85" cy="15" rx="3" ry="3" fill="none" stroke="#00ff41" strokeWidth="1" />
      {/* Fuselage */}
      <path d="M50 40 L40 50 L40 65 L55 72 L110 72 L120 65 L120 50 L110 40 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Cockpit window */}
      <path d="M42 50 L50 42 L75 42 L75 52 L42 52 Z" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Tail boom */}
      <path d="M120 52 L175 48 L180 42 L185 48 L180 54 L175 52 L120 58" fill="none" stroke="#00ff41" strokeWidth="1.2" />
      {/* Tail rotor */}
      <line x1="182" y1="35" x2="182" y2="58" stroke="#00ff41" strokeWidth="1" opacity="0.7" />
      <circle cx="182" cy="47" r="2" fill="none" stroke="#00ff41" strokeWidth="0.8" />
      {/* Landing skids */}
      <line x1="50" y1="72" x2="50" y2="80" stroke="#00ff41" strokeWidth="1" />
      <line x1="110" y1="72" x2="110" y2="80" stroke="#00ff41" strokeWidth="1" />
      <line x1="40" y1="80" x2="65" y2="80" stroke="#00ff41" strokeWidth="1.5" />
      <line x1="95" y1="80" x2="120" y2="80" stroke="#00ff41" strokeWidth="1.5" />
      {/* Weapon pylons */}
      <line x1="55" y1="65" x2="35" y2="68" stroke="#00ff41" strokeWidth="0.8" opacity="0.4" />
      <line x1="110" y1="65" x2="130" y2="68" stroke="#00ff41" strokeWidth="0.8" opacity="0.4" />
    </svg>
  ),
  missile: (
    <svg viewBox="0 0 200 100" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Missile body */}
      <path d="M30 50 L25 46 L165 46 L180 50 L165 54 L25 54 Z" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Nose cone */}
      <path d="M180 50 L195 50" stroke="#00ff41" strokeWidth="2" />
      <path d="M180 47 Q190 50 180 53" fill="none" stroke="#00ff41" strokeWidth="1" />
      {/* Fins — rear */}
      <line x1="35" y1="46" x2="25" y2="32" stroke="#00ff41" strokeWidth="1.5" />
      <line x1="35" y1="54" x2="25" y2="68" stroke="#00ff41" strokeWidth="1.5" />
      <line x1="30" y1="32" x2="25" y2="32" stroke="#00ff41" strokeWidth="1" />
      <line x1="30" y1="68" x2="25" y2="68" stroke="#00ff41" strokeWidth="1" />
      {/* Fins — mid */}
      <line x1="100" y1="46" x2="95" y2="38" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <line x1="100" y1="54" x2="95" y2="62" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Exhaust */}
      <path d="M25 47 L15 44 M25 50 L10 50 M25 53 L15 56" stroke="#00ff41" strokeWidth="0.8" opacity="0.4" strokeDasharray="2 2" />
      {/* Seeker head */}
      <circle cx="178" cy="50" r="2" fill="none" stroke="#00ff41" strokeWidth="0.8" opacity="0.5" />
    </svg>
  ),
  air_defense: (
    <svg viewBox="0 0 200 110" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Vehicle base */}
      <rect x="35" y="65" width="130" height="18" rx="3" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Wheels */}
      <circle cx="55" cy="88" r="7" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="100" cy="88" r="7" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      <circle cx="145" cy="88" r="7" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Launcher rail */}
      <path d="M80 65 L85 55 L90 48 L160 20" fill="none" stroke="#00ff41" strokeWidth="2" />
      <path d="M85 65 L90 55 L95 48 L165 20" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Missiles on rail */}
      <rect x="105" y="30" width="25" height="4" rx="2" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.7" transform="rotate(-17 117 32)" />
      <rect x="120" y="24" width="25" height="4" rx="2" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.7" transform="rotate(-17 132 26)" />
      {/* Radar dish */}
      <path d="M55 65 L55 50 L45 40 Q55 35 65 40 L55 50" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Radar waves */}
      <path d="M50 35 Q55 30 60 35" fill="none" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" />
      <path d="M47 30 Q55 23 63 30" fill="none" stroke="#00ff41" strokeWidth="0.5" opacity="0.2" />
    </svg>
  ),
  default: (
    <svg viewBox="0 0 200 100" className="equipment-silhouette" xmlns="http://www.w3.org/2000/svg">
      {/* Generic military equipment — crate/container */}
      <rect x="30" y="25" width="140" height="55" rx="3" fill="none" stroke="#00ff41" strokeWidth="1.5" />
      {/* Cross straps */}
      <line x1="30" y1="25" x2="170" y2="80" stroke="#00ff41" strokeWidth="0.8" opacity="0.3" />
      <line x1="170" y1="25" x2="30" y2="80" stroke="#00ff41" strokeWidth="0.8" opacity="0.3" />
      {/* Military star */}
      <circle cx="100" cy="52" r="15" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.5" />
      <path d="M100 38 L103.5 48 L114 48 L105.5 54 L108.5 64 L100 58 L91.5 64 L94.5 54 L86 48 L96.5 48 Z" fill="none" stroke="#00ff41" strokeWidth="1" opacity="0.6" />
      {/* Classification markings */}
      <line x1="40" y1="30" x2="70" y2="30" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" />
      <line x1="130" y1="30" x2="160" y2="30" stroke="#00ff41" strokeWidth="0.5" opacity="0.3" />
    </svg>
  ),
};

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

interface EquipmentViewerProps {
  modelUrl?: string;
  equipmentType: string;
  name: string;
  width?: number | string;
  height?: number | string;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function EquipmentViewer({
  modelUrl,
  equipmentType,
  name,
  width = 300,
  height = 200,
}: EquipmentViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [modelViewerLoaded, setModelViewerLoaded] = useState(false);

  // Dynamically import model-viewer (web component, no SSR)
  useEffect(() => {
    if (modelUrl && typeof window !== "undefined") {
      import("@google/model-viewer")
        .then(() => setModelViewerLoaded(true))
        .catch(() => {
          /* model-viewer unavailable, fallback to silhouette */
        });
    }
  }, [modelUrl]);

  const silhouette =
    SILHOUETTES[equipmentType] || SILHOUETTES.default;

  return (
    <div
      ref={containerRef}
      className="equipment-viewer-container relative overflow-hidden rounded-sm"
      style={{ width, height }}
    >
      {/* Blueprint grid background */}
      <div className="absolute inset-0 equipment-blueprint-grid" />

      {/* HUD corner brackets */}
      <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-hairline/40" />
      <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-hairline/40" />
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-hairline/40" />
      <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-hairline/40" />

      {modelUrl && modelViewerLoaded ? (
        /* ---------- 3D Model Viewer ---------- */
        <div className="relative w-full h-full">
          {/* model-viewer is a web component */}
          <model-viewer
            src={modelUrl}
            alt={name}
            auto-rotate=""
            camera-controls=""
            shadow-intensity="1"
            exposure="0.8"
            camera-orbit="45deg 55deg 105%"
            interaction-prompt="auto"
            loading="eager"
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "transparent",
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              ["--poster-color" as any]: "transparent",
            }}
          />
          {/* Loading overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 transition-opacity model-viewer-loading">
            <div className="w-8 h-8 border-2 border-hairline/30 border-t-accent-breeze rounded-full animate-spin" />
          </div>
        </div>
      ) : (
        /* ---------- SVG Silhouette Fallback ---------- */
        <div className="relative w-full h-full flex items-center justify-center p-4">
          {/* Scanning line animation */}
          <div className="equipment-scan-line" />

          {/* SVG silhouette */}
          <div className="relative z-10 w-full h-full flex items-center justify-center equipment-glow-pulse">
            {silhouette}
          </div>

          {/* "3D MODEL COMING SOON" label */}
          {!modelUrl && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
              <span className="font-mono text-[8px] tracking-caption-mono-sm text-accent-breeze/25 uppercase">
                3D Model Coming Soon
              </span>
            </div>
          )}
        </div>
      )}

      {/* Equipment name overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-canvas/80 to-transparent px-3 py-1.5">
        <span className="font-mono text-[9px] tracking-caption-mono-sm text-accent-breeze/70 uppercase truncate block">
          {name}
        </span>
      </div>
    </div>
  );
}
