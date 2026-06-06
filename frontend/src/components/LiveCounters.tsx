'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatCard } from '@/components/StatCard';
import { getAnalyticsLive, type AnalyticsLive } from '@/lib/api';
import { isApiError } from '@/lib/api-errors';

const POLL_INTERVAL_MS = 10_000;

const FALLBACK: AnalyticsLive = {
  active_simulations: 0,
  total_simulations: 0,
  total_scenarios: 0,
  registered_users: 0,
};

type CounterConfig = {
  key: keyof AnalyticsLive;
  title: string;
  icon: string;
  subtitle: string;
  color?: string;
};

const COUNTERS: CounterConfig[] = [
  {
    key: 'active_simulations',
    title: 'Active Simulations',
    icon: '⚡',
    subtitle: 'Running now',
    color: 'text-[#4a9e7a]',
  },
  {
    key: 'total_simulations',
    title: 'Total Simulations',
    icon: '🎯',
    subtitle: 'All-time runs',
  },
  {
    key: 'total_scenarios',
    title: 'Total Scenarios',
    icon: '🌐',
    subtitle: 'Theaters modeled',
  },
  {
    key: 'registered_users',
    title: 'Registered Users',
    icon: '👤',
    subtitle: 'Platform accounts',
    color: 'text-[#c9983a]',
  },
];

function AnimatedStatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color?: string;
}) {
  const [pulse, setPulse] = useState(false);
  const prevValue = useRef(value);

  useEffect(() => {
    if (prevValue.current !== value) {
      prevValue.current = value;
      setPulse(true);
      const timer = window.setTimeout(() => setPulse(false), 400);
      return () => window.clearTimeout(timer);
    }
  }, [value]);

  return (
    <div
      className={`transition-all duration-300 ease-out ${
        pulse ? 'scale-[1.02] opacity-100' : 'scale-100 opacity-95'
      }`}
    >
      <StatCard title={title} value={value} subtitle={subtitle} icon={icon} color={color} />
    </div>
  );
}

export default function LiveCounters({ className = '' }: { className?: string }) {
  const [data, setData] = useState<AnalyticsLive>(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const live = await getAnalyticsLive();
      setData(live);
      setError(false);
    } catch (e) {
      setError(true);
      if (!isApiError(e)) console.warn('Live counters unavailable', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [refresh]);

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-4 mb-3">
        <span className="font-mono text-[9px] tracking-[0.28em] uppercase text-[#6a788c]">
          Live Platform Counters
        </span>
        <span
          className={`font-mono text-[8px] tracking-[0.20em] uppercase ${
            error ? 'text-[#b84444]/80' : 'text-[#4a9e7a]/80'
          }`}
        >
          {loading ? 'Syncing…' : error ? 'Stale — refresh failed' : 'Updates every 10s'}
        </span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {COUNTERS.map((counter) => (
          <AnimatedStatCard
            key={counter.key}
            title={counter.title}
            value={loading && !error ? 0 : data[counter.key]}
            subtitle={counter.subtitle}
            icon={counter.icon}
            color={counter.color}
          />
        ))}
      </div>
    </div>
  );
}