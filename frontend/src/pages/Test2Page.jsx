// src/pages/Test2Page.jsx — Lifestyle Check-In (40%)
import React, { useState, useEffect } from 'react';
import { api } from '../api';
import StepIndicator from '../components/StepIndicator';

const SLIDERS = [
  { id: 'sleep_quality', label: 'Sleep Quality', icon: '😴', lowLabel: 'Poor', highLabel: 'Excellent', desc: 'How well did you sleep last night?' },
  { id: 'energy_level', label: 'Energy Level', icon: '⚡', lowLabel: 'Exhausted', highLabel: 'Energized', desc: 'How energetic do you feel today?' },
  { id: 'stress_level', label: 'Stress Level', icon: '🌀', lowLabel: 'No stress', highLabel: 'Extreme stress', desc: 'Rate your current stress level (lower is better)', invert: true },
  { id: 'motivation', label: 'Motivation', icon: '🚀', lowLabel: 'None', highLabel: 'Very motivated', desc: 'How motivated do you feel today?' },
  { id: 'social_interaction', label: 'Social Interaction', icon: '🤝', lowLabel: 'Very isolated', highLabel: 'Very social', desc: 'How much did you interact socially today?' },
  { id: 'physical_activity', label: 'Physical Activity', icon: '🏃', lowLabel: 'No activity', highLabel: 'Very active', desc: 'How physically active were you today?' },
  { id: 'appetite', label: 'Appetite & Nutrition', icon: '🍎', lowLabel: 'Poor appetite', highLabel: 'Healthy eating', desc: 'How is your appetite and nutrition today?' },
];

function getSliderColor(val, invert) {
  const pct = invert ? 100 - ((val - 1) / 9) * 100 : ((val - 1) / 9) * 100;
  if (pct >= 70) return '#22c55e';
  if (pct >= 45) return '#f59e0b';
  return '#f43f5e';
}

export default function Test2Page({ setPage }) {
  const [values, setValues] = useState({
    sleep_quality: 5, energy_level: 5, stress_level: 5,
    motivation: 5, social_interaction: 5, physical_activity: 5, appetite: 5,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [todayStatus, setTodayStatus] = useState(null);

  useEffect(() => {
    api.getTodayStatus().then(setTodayStatus).catch(() => {});
  }, []);

  const set = (k, v) => setValues((prev) => ({ ...prev, [k]: Number(v) }));

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.submitTest2(values);
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    const s = result.test2_score;
    const color = s >= 75 ? '#22c55e' : s >= 55 ? '#00d4aa' : s >= 35 ? '#f59e0b' : '#f43f5e';
    return (
      <div className="animate-scaleIn" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: '48px 40px' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🏃</div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8 }}>Test 2 Complete!</h2>
          <div style={{ fontSize: 64, fontWeight: 800, color, fontFamily: 'var(--font-display)', lineHeight: 1, margin: '16px 0' }}>{s}</div>
          <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 24 }}>/ 100 — Lifestyle Score</div>
          <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 24, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>This score contributes <strong style={{ color: '#a78bfa' }}>40%</strong> to your daily composite score</p>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setPage('camera')}>Next: Camera Test →</button>
            <button className="btn btn-ghost" onClick={() => setPage('dashboard')}>← Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <StepIndicator currentPage="test2" status={todayStatus} />
      <h1 className="page-title">🏃 Test 2 — Lifestyle Check-In</h1>
      <p className="page-subtitle">7 lifestyle dimensions to assess your physical wellbeing · Weight: <strong style={{ color: '#a78bfa' }}>40%</strong></p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {SLIDERS.map((s) => {
          const val = values[s.id];
          const color = getSliderColor(val, s.invert);
          return (
            <div key={s.id} className="card" style={{ padding: '20px 24px' }}>
              <div className="slider-header" style={{ marginBottom: 4 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontSize: 22 }}>{s.icon}</span>
                  <div>
                    <div className="slider-title">{s.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.desc}</div>
                  </div>
                </div>
                <div className="slider-value" style={{ color }}>{val}</div>
              </div>
              <input
                type="range" min={1} max={10} value={val}
                onChange={(e) => set(s.id, e.target.value)}
                style={{ '--track-color': color }}
              />
              <div className="slider-labels">
                <span>{s.lowLabel}</span>
                <span>{s.highLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live preview */}
      <div className="card mt-4" style={{ padding: '16px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
          {SLIDERS.map((s) => (
            <div key={s.id} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18 }}>{s.icon}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: getSliderColor(values[s.id], s.invert) }}>{values[s.id]}</div>
              <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{s.label.split(' ')[0]}</div>
            </div>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error mt-4">{error}</div>}

      <button
        className="btn btn-primary btn-full btn-lg"
        style={{ marginTop: 20 }}
        disabled={loading}
        onClick={submit}
      >
        {loading ? '⌛ Calculating...' : 'Submit Lifestyle Check-In →'}
      </button>
    </div>
  );
}
