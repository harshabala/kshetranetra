'use client'

import React, { useEffect, useRef } from 'react';

interface Props { isOpen: boolean; onClose: () => void; }

const GROUPS = [
  {
    title: 'NAVIGATION',
    shortcuts: [
      { keys: ['G', 'D'], desc: 'Dashboard' },
      { keys: ['G', 'S'], desc: 'Scenarios' },
      { keys: ['G', 'M'], desc: 'Map' },
      { keys: ['G', 'I'], desc: 'Inventory' },
      { keys: ['G', 'A'], desc: 'Analytics' },
    ]
  },
  {
    title: 'SIMULATION',
    shortcuts: [
      { keys: ['Space'], desc: 'Play / Pause' },
      { keys: ['N'], desc: 'Next Turn' },
      { keys: ['R'], desc: 'Reset' },
      { keys: ['1'], desc: 'Speed 1x' },
      { keys: ['2'], desc: 'Speed 2x' },
      { keys: ['3'], desc: 'Speed 4x' },
    ]
  },
  {
    title: 'VIEW',
    shortcuts: [
      { keys: ['T'], desc: 'Toggle Theme' },
      { keys: ['F'], desc: 'Fullscreen' },
      { keys: ['Esc'], desc: 'Close Modal' },
    ]
  },
  {
    title: 'SEARCH',
    shortcuts: [
      { keys: ['⌘', 'K'], desc: 'Command Palette' },
      { keys: ['/'], desc: 'Focus Search' },
    ]
  },
  {
    title: 'WAR ROOM',
    shortcuts: [
      { keys: ['⌘', '⏎'], desc: 'Launch simulation' },
      { keys: ['Esc'], desc: 'Reset / cancel' },
      { keys: ['⌘', 'R'], desc: 'Reset workspace' },
      { keys: ['⌘', 'E'], desc: 'Export report' },
      { keys: ['⌘', 'F'], desc: 'Fork scenario' },
      { keys: ['⌘', 'K'], desc: 'Open command palette' },
    ]
  }
];

export const KeyboardShortcutsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div ref={backdropRef} onClick={e => { if (e.target === backdropRef.current) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas-soft/60 backdrop-blur-sm font-mono">
      <div className="bg-canvas border border-hairline w-full max-w-xl mx-4 overflow-hidden">
        <div className="p-4 bg-canvas-soft border-b border-hairline flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm">⌨️</span>
            <span className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm">Keyboard Shortcuts</span>
          </div>
          <button onClick={onClose} aria-label="Close keyboard shortcuts" className="text-body-mid hover:text-ink text-sm">✕</button>
        </div>

        <div className="p-4 grid grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
          {GROUPS.map(group => (
            <div key={group.title}>
              <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block mb-2">{group.title}</span>
              <div className="space-y-1.5">
                {group.shortcuts.map((sc, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {sc.keys.map((k, j) => (
                        <React.Fragment key={j}>
                          {j > 0 && <span className="text-[11px] text-slate-700">+</span>}
                          <kbd className="px-1.5 py-0.5 text-[11px] font-normal text-ink bg-slate-800 border border-hairline min-w-[22px] text-center">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                    <span className="text-[11px] text-body-mid">{sc.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-hairline text-center">
          <span className="text-[11px] text-slate-700">Press <kbd className="px-1 py-0.5 text-[11px] bg-slate-800 border border-hairline">?</kbd> to toggle this modal</span>
        </div>
      </div>
    </div>
  );
};
