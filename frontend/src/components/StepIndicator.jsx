// src/components/StepIndicator.jsx — Test Progress Steps
import React from 'react';

const STEPS = [
  { id: 'test1', label: 'Questionnaire', icon: '🧪', weight: '40%' },
  { id: 'test2', label: 'Lifestyle', icon: '🏃', weight: '40%' },
  { id: 'camera', label: 'Camera', icon: '📷', weight: '20%' },
  { id: 'summary', label: 'Summary', icon: '📊', weight: '' },
];

export default function StepIndicator({ currentPage, status }) {
  const currentIdx = STEPS.findIndex((s) => s.id === currentPage);

  const isDone = (id) => {
    if (id === 'test1') return status?.test1_done;
    if (id === 'test2') return status?.test2_done;
    if (id === 'camera') return status?.face_done;
    if (id === 'summary') return status?.daily_score !== null && status?.daily_score !== undefined;
    return false;
  };

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0, marginBottom: 28, padding: '0 4px' }}>
      {STEPS.map((step, idx) => {
        const done = isDone(step.id);
        const active = idx === currentIdx;
        const isLast = idx === STEPS.length - 1;

        return (
          <React.Fragment key={step.id}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 60 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                border: `2px solid ${done ? 'var(--accent-green)' : active ? 'var(--accent-teal)' : 'var(--border)'}`,
                background: done ? 'var(--accent-green-dim)' : active ? 'var(--accent-teal-dim)' : 'var(--bg-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                boxShadow: active ? '0 0 12px rgba(0,212,170,0.4)' : done ? '0 0 8px rgba(34,197,94,0.3)' : 'none',
                transition: 'all 0.3s ease',
              }}>
                {done ? '✓' : step.icon}
              </div>
              <div style={{
                fontSize: 10,
                color: done ? 'var(--accent-green)' : active ? 'var(--accent-teal)' : 'var(--text-muted)',
                fontWeight: active ? 700 : 500,
                textAlign: 'center',
                lineHeight: 1.3,
              }}>
                {step.label}
                {step.weight && <div style={{ fontSize: 9, opacity: 0.7 }}>{step.weight}</div>}
              </div>
            </div>
            {!isLast && (
              <div style={{
                flex: 1,
                height: 2,
                background: done ? 'var(--accent-teal)' : 'var(--border)',
                marginTop: 19,
                transition: 'background 0.3s ease',
              }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
