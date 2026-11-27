'use client';

import React, { useState, useMemo } from 'react';
import { FilterSelect, PanelCloseButton } from '@/components/ui';

interface ExerciseResponse { country: string; reaction: string; }

interface MilitaryExercise {
  name: string;
  type: 'bilateral' | 'multilateral' | 'unilateral';
  participants: string[];
  location: string;
  start_date: string;
  duration_days: number;
  forces_involved: string;
  objectives: string[];
  significance: string;
  response_from: ExerciseResponse[];
}

interface MilitaryExercisesProps {
  exercises: MilitaryExercise[];
}

const TYPE_COLORS: Record<string, string> = { bilateral: '#00e5ff', multilateral: '#00ff41', unilateral: '#ffbf00' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function MilitaryExercises({ exercises }: MilitaryExercisesProps) {
  const [filterParticipant, setFilterParticipant] = useState('');
  const [filterType, setFilterType] = useState('');
  const [selectedEx, setSelectedEx] = useState<MilitaryExercise | null>(null);

  const allParticipants = useMemo(() => {
    const set = new Set<string>();
    exercises.forEach((e) => e.participants.forEach((p) => set.add(p)));
    return Array.from(set).sort();
  }, [exercises]);

  const filtered = useMemo(() => {
    let result = [...exercises];
    if (filterParticipant) result = result.filter((e) => e.participants.includes(filterParticipant));
    if (filterType) result = result.filter((e) => e.type === filterType);
    return result.sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
  }, [exercises, filterParticipant, filterType]);

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <FilterSelect label="Filter exercises by participant" value={filterParticipant} onChange={(e) => setFilterParticipant(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Participants</option>
          {allParticipants.map((p) => <option key={p} value={p}>{p}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter exercises by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Types</option>
          <option value="bilateral">Bilateral</option>
          <option value="multilateral">Multilateral</option>
          <option value="unilateral">Unilateral</option>
        </FilterSelect>
      </div>

      {/* Calendar grid */}
      <div style={{ overflowX: 'auto', marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '140px repeat(12, 1fr)', gap: 2, minWidth: 900 }}>
          <div style={{ color: '#7d8187', fontSize: 11, padding: 4 }}>EXERCISE</div>
          {MONTHS.map((m) => (
            <div key={m} style={{ color: '#7d8187', fontSize: 11, textAlign: 'center', padding: 4 }}>{m}</div>
          ))}
          {filtered.map((ex) => {
            const date = new Date(ex.start_date);
            const startMonth = date.getMonth();
            const spanMonths = Math.max(1, Math.ceil(ex.duration_days / 30));
            const color = TYPE_COLORS[ex.type];
            const isSelected = selectedEx?.name === ex.name;

            return (
              <React.Fragment key={ex.name}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect exercise ${ex.name}`}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze rounded-sm"
                  style={{ color: '#7d8187', fontSize: 11, padding: '6px 4px', cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  onClick={() => setSelectedEx(isSelected ? null : ex)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedEx(isSelected ? null : ex);
                    }
                  }}
                >
                  {ex.name}
                </div>
                {Array.from({ length: 12 }, (_, m) => {
                  const isInRange = m >= startMonth && m < startMonth + spanMonths;
                  return (
                    <div key={m}
                      role={isInRange ? 'button' : undefined}
                      tabIndex={isInRange ? 0 : undefined}
                      aria-label={isInRange ? `Inspect exercise ${ex.name} in ${MONTHS[m]}` : undefined}
                      onClick={() => isInRange ? setSelectedEx(isSelected ? null : ex) : null}
                      onKeyDown={(e) => {
                        if (isInRange && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setSelectedEx(isSelected ? null : ex);
                        }
                      }}
                      className={isInRange ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze' : undefined}
                      style={{
                        background: isInRange ? color + '33' : 'transparent',
                        border: isInRange ? `1px solid ${color}55` : '1px solid #ffffff05',
                        borderRadius: 3, cursor: isInRange ? 'pointer' : 'default',
                        minHeight: 20,
                      }}
                    />
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        {Object.entries(TYPE_COLORS).map(([t, c]) => (
          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: c }} />
            <span style={{ color: '#7d8187', fontSize: 11, textTransform: 'capitalize' }}>{t}</span>
          </div>
        ))}
      </div>

      {/* Detail panel */}
      {selectedEx && (
        <div style={{ background: '#191919', border: `1px solid ${TYPE_COLORS[selectedEx.type]}55`, borderRadius: 8, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <span style={{ color: '#dadbdf', fontSize: 16, fontWeight: 'bold' }}>{selectedEx.name}</span>
              <span style={{ background: TYPE_COLORS[selectedEx.type] + '22', color: TYPE_COLORS[selectedEx.type], padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold', marginLeft: 8, textTransform: 'uppercase' }}>{selectedEx.type}</span>
            </div>
            <PanelCloseButton onClick={() => setSelectedEx(null)} label="Close exercise detail" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 12 }}>
            <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>LOCATION</div><div style={{ color: '#ffbf00', fontSize: 12 }}>{selectedEx.location}</div></div>
            <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>DATE / DURATION</div><div style={{ color: '#00e5ff', fontSize: 12 }}>{selectedEx.start_date} ({selectedEx.duration_days} days)</div></div>
            <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>FORCES</div><div style={{ color: '#00ff41', fontSize: 12 }}>{selectedEx.forces_involved}</div></div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>PARTICIPANTS</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {selectedEx.participants.map((p) => (
                <span key={p} style={{ background: '#00ff4111', color: '#00ff41', padding: '2px 8px', borderRadius: 3, fontSize: 11 }}>{p}</span>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>OBJECTIVES</div>
            {selectedEx.objectives.map((o, i) => (
              <div key={i} style={{ color: '#dadbdf', fontSize: 11, padding: '2px 0' }}>• {o}</div>
            ))}
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>SIGNIFICANCE</div>
            <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6 }}>{selectedEx.significance}</div>
          </div>

          {selectedEx.response_from.length > 0 && (
            <div>
              <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>ADVERSARY RESPONSE</div>
              {selectedEx.response_from.map((r, i) => (
                <div key={i} style={{ color: '#ff7a17', fontSize: 11, padding: '2px 0' }}>
                  <span style={{ color: '#ff0040', fontWeight: 'bold' }}>{r.country}:</span> {r.reaction}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
