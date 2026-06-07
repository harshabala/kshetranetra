'use client';

import React, { useEffect, useState } from 'react';

export default function LoadingScreen() {
  const [bootSequence, setBootSequence] = useState<string[]>([]);

  const bootMessages = [
    'Initializing KshetraNetra',
    'Establishing secure channel',
    'Loading strategic database',
    'Connecting to intelligence network',
    'Synchronizing telemetry',
    'Calibrating predictive models',
    'Verifying clearance',
    'System ready',
  ];

  useEffect(() => {
    let currentIndex = 0;
    const intervals: NodeJS.Timeout[] = [];

    const displayNextMessage = () => {
      if (currentIndex < bootMessages.length) {
        setBootSequence((prev) => [...prev, bootMessages[currentIndex]]);
        currentIndex++;
        intervals.push(setTimeout(displayNextMessage, 400 + Math.random() * 200));
      }
    };

    displayNextMessage();

    return () => {
      intervals.forEach((interval) => clearTimeout(interval));
    };
  }, []);

  const progress = (bootSequence.length / bootMessages.length) * 100;

  return (
    <div className="w-full h-screen bg-canvas flex items-center justify-center relative overflow-hidden">
      <div className="relative z-10 max-w-2xl px-8 w-full">
        <div className="text-center mb-12">
          <div className="font-mono text-caption-mono uppercase tracking-caption-mono text-body-mid mb-3">
            SYSTEM BOOT
          </div>
          <h1 className="font-sans text-display-sm font-normal tracking-display-sm text-ink mb-2">
            KshetraNetra
          </h1>
          <p className="font-sans text-body-sm text-body-mid">
            Defense intelligence platform
          </p>
        </div>

        <div className="kn-card p-6 space-y-3 min-h-48">
          {bootSequence.map((msg, idx) => (
            <div key={idx} className="text-body text-body-sm leading-relaxed animate-kn-fade-in">
              <span className="text-body-mid font-mono">{'>'}</span> {msg}
            </div>
          ))}

          {bootSequence.length < bootMessages.length && (
            <div className="flex items-center gap-2 text-body-mid">
              <span>{'>'}</span>
              <span className="w-2 h-4 bg-ink loading-dot-pulse" />
            </div>
          )}
        </div>

        <div className="mt-6 kn-card p-2">
          <div
            className="h-0.5 bg-ink transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-4 text-center font-mono text-caption-mono-sm text-body-mid">
          {Math.round(progress)}% complete
        </div>
      </div>
    </div>
  );
}