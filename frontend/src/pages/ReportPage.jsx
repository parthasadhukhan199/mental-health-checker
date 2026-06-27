// src/pages/ReportPage.jsx — 30-Day Mental Health Report
import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api';
import LineChart from '../components/LineChart';
import ScoreGauge from '../components/ScoreGauge';

function DiagnosisCard({ diagnosis }) {
  const colorMap = { optimal: '#22c55e', mild: '#00d4aa', moderate: '#f59e0b', high: '#f43f5e' };
  const bgMap = { optimal: 'rgba(34,197,94,0.08)', mild: 'rgba(0,212,170,0.08)', moderate: 'rgba(245,158,11,0.08)', high: 'rgba(244,63,94,0.08)' };
  const color = colorMap[diagnosis.level] || '#00d4aa';
  const bg = bgMap[diagnosis.level] || 'rgba(0,212,170,0.08)';

  return (
    <div className="report-diagnosis-card" style={{ background: bg, borderColor: `${color}40`, color }}>
      <div className="diagnosis-level">{diagnosis.icon}</div>
      <div className="diagnosis-category" style={{ color }}>{diagnosis.category}</div>
      <div className="diagnosis-desc" style={{ color: 'var(--text-secondary)' }}>{diagnosis.description}</div>
      <div style={{ marginTop: 12, fontSize: 13, background: `${color}15`, border: `1px solid ${color}30`, borderRadius: 'var(--radius-sm)', padding: '8px 14px', display: 'inline-block' }}>
        {diagnosis.trend_message}
      </div>
    </div>
  );
}

function CalendarHeatmap({ data }) {
  const scoreMap = {};
  data.forEach((d) => { scoreMap[d.date] = d.score; });

  const today = new Date();
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    days.push({ key, score: scoreMap[key] || null, day: d.getDate() });
  }

  const getClass = (score) => {
    if (score === null) return '';
    if (score >= 75) return 'score-high';
    if (score >= 45) return 'score-mid';
    return 'score-low';
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 6 }}>
        {days.map((d) => (
          <div
            key={d.key}
            className={`calendar-day ${d.score ? 'has-data' : ''} ${getClass(d.score)}`}
            title={d.score ? `${d.key}: ${d.score}/100` : d.key}
            style={{ aspectRatio: 1, fontSize: 10, color: 'var(--text-muted)', position: 'relative' }}
          >
            {d.day}
            {d.score && (
              <div style={{ position: 'absolute', bottom: 1, left: '50%', transform: 'translateX(-50%)', fontSize: 7, fontWeight: 700 }}>
                {d.score}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 10, color: 'var(--text-muted)' }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}><div style={{ width: 10, height: 10, background: 'rgba(34,197,94,0.3)', borderRadius: 2 }} />≥75 Optimal</div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}><div style={{ width: 10, height: 10, background: 'rgba(245,158,11,0.3)', borderRadius: 2 }} />45–74 Moderate</div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}><div style={{ width: 10, height: 10, background: 'rgba(244,63,94,0.3)', borderRadius: 2 }} />&lt;45 High Risk</div>
      </div>
    </div>
  );
}

export default function ReportPage({ setPage }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getReport30Day()
      .then(setReport)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-overlay"><div className="loading-spinner" /><p className="loading-text">Generating your 30-day report...</p></div>;
  }

  if (error) {
    return (
      <div>
        <h1 className="page-title">📋 30-Day Report</h1>
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  if (!report || report.days_completed === 0) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center', padding: '60px 20px' }}>
        <div style={{ fontSize: 80, marginBottom: 20 }}>📋</div>
        <h1 className="page-title">30-Day Report</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 32, lineHeight: 1.7 }}>
          You haven't started your 30-day journey yet.<br />Complete your first daily check-in to begin tracking!
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => setPage('test1')}>Start Day 1 →</button>
      </div>
    );
  }

  const { days_completed, is_complete, avg_score, min_score, max_score, trend, diagnosis, daily_scores } = report;

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-title">📋 30-Day Mental Health Report</h1>
          <p className="page-subtitle">Generated {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {!is_complete && (
            <span className="badge badge-amber">{days_completed}/30 Days</span>
          )}
          {is_complete && (
            <span className="badge badge-green">✅ Complete Report</span>
          )}
          <button
            className="btn btn-outline btn-sm"
            onClick={() => window.print()}
            title="Print / Save as PDF"
          >
            🖨️ Print Report
          </button>
        </div>
      </div>

      {/* Incomplete notice */}
      {!is_complete && (
        <div className="alert alert-warning mb-6">
          ⚠️ This is a partial report based on {days_completed} days. Complete all 30 days for your full diagnosis.
          <strong> {30 - days_completed} days remaining.</strong>
        </div>
      )}

      {/* Diagnosis Card */}
      {diagnosis && <DiagnosisCard diagnosis={diagnosis} />}

      {/* Stats Row */}
      <div className="stats-grid mb-6">
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-value">{days_completed}</div>
          <div className="stat-label">Days Tracked</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-value">{avg_score}</div>
          <div className="stat-label">Average Score</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⬆️</div>
          <div className="stat-value">{max_score}</div>
          <div className="stat-label">Best Day</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⬇️</div>
          <div className="stat-value">{min_score}</div>
          <div className="stat-label">Lowest Day</div>
        </div>
      </div>

      {/* Average Score Gauge */}
      <div className="grid-2 mb-6">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3 className="section-title" style={{ alignSelf: 'flex-start' }}>30-Day Average</h3>
          <ScoreGauge score={avg_score} size={180} animated />
        </div>
        <div className="card">
          <h3 className="section-title">Activity Heatmap</h3>
          <CalendarHeatmap data={daily_scores} />
        </div>
      </div>

      {/* Progress Chart */}
      <div className="card mb-6">
        <h3 className="section-title">Score Trend Over Time</h3>
        <LineChart data={daily_scores.map((d) => ({ date: d.date, score: d.composite_score }))} height={180} />
      </div>

      {/* Recommendations */}
      {diagnosis?.recommendations?.length > 0 && (
        <div className="card mb-6">
          <h3 className="section-title">📌 Personalized Recommendations</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {diagnosis.recommendations.map((rec, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 16px', background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <span style={{ color: 'var(--accent-teal)', fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                {rec}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Day-by-day table */}
      {daily_scores.length > 0 && (
        <div className="card">
          <h3 className="section-title">Daily Log</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['Day', 'Date', 'Test 1', 'Test 2', 'Camera', 'Composite', 'Status'].map((h) => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {daily_scores.map((d, i) => {
                  const score = d.composite_score;
                  const color = score >= 75 ? '#22c55e' : score >= 55 ? '#00d4aa' : score >= 35 ? '#f59e0b' : '#f43f5e';
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '8px 12px', color: 'var(--text-muted)' }}>Day {i + 1}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{d.date}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--accent-teal)' }}>{d.test1_score ?? '—'}</td>
                      <td style={{ padding: '8px 12px', color: '#a78bfa' }}>{d.test2_score ?? '—'}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--accent-amber)' }}>{d.face_score ?? '—'}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 700, color }}>{score}</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ fontSize: 10, background: `${color}20`, color, padding: '2px 8px', borderRadius: 'var(--radius-full)', fontWeight: 600 }}>
                          {d.wellness_status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ marginTop: 24 }}>
        <button className="btn btn-ghost" onClick={() => setPage('dashboard')}>← Back to Dashboard</button>
      </div>
    </div>
  );
}
