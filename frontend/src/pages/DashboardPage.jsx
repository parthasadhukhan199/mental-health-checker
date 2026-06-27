// src/pages/DashboardPage.jsx
import React, { useState, useEffect } from 'react';
import { api } from '../api';
import ScoreGauge from '../components/ScoreGauge';
import LineChart from '../components/LineChart';
import { useAuth } from '../AuthContext';

function StatusBadge({ status }) {
  const map = {
    'Optimal Wellness': 'badge-green',
    'Mild Stress': 'badge-teal',
    'Moderate Risk': 'badge-amber',
    'High Risk': 'badge-rose',
  };
  return <span className={`badge ${map[status] || 'badge-teal'}`}>{status}</span>;
}

export default function DashboardPage({ setPage }) {
  const { user } = useAuth();
  const [status, setStatus] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getTodayStatus().catch(() => null),
      api.getProgress().catch(() => null),
    ]).then(([s, p]) => {
      setStatus(s);
      setProgress(p);
    }).finally(() => setLoading(false));
  }, []);

  const streak = progress?.streak || 0;
  const daysLeft = Math.max(0, 30 - (progress?.days_completed || 0));
  const todayScore = status?.daily_score;
  const todayDone = status?.all_done;

  const checklistItems = [
    { id: 'test1', label: 'Mental Health Questionnaire', icon: '🧪', done: status?.test1_done, page: 'test1', weight: '40%', score: status?.test1_score },
    { id: 'test2', label: 'Lifestyle Check-In', icon: '🏃', done: status?.test2_done, page: 'test2', weight: '40%', score: status?.test2_score },
    { id: 'camera', label: 'Face Emotion Camera', icon: '📷', done: status?.face_done, page: 'camera', weight: '20%', score: status?.face_score },
  ];

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner" />
        <p className="loading-text">Loading your wellness data...</p>
      </div>
    );
  }

  return (
    <div className="animate-fadeInUp">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="page-title">Welcome back, {user?.username?.split(' ')[0] || 'there'} 👋</h1>
          <p className="page-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {streak > 0 && (
            <div className="badge badge-amber" style={{ fontSize: 13, padding: '8px 14px' }}>
              🔥 {streak}-Day Streak
            </div>
          )}
          <div className="badge badge-violet" style={{ fontSize: 13, padding: '8px 14px' }}>
            📅 Day {progress?.days_completed || 0}/30
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="stats-grid mb-6">
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-value">{progress?.days_completed || 0}</div>
          <div className="stat-label">Days Completed</div>
          <div className="stat-change">↑ {daysLeft} days remaining</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-value">{streak}</div>
          <div className="stat-label">Current Streak</div>
          {streak >= 7 && <div className="stat-change">🏆 {streak >= 30 ? 'Perfect!' : 'Keep going!'}</div>}
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-value">{todayScore !== null && todayScore !== undefined ? todayScore : '—'}</div>
          <div className="stat-label">Today's Score</div>
          {todayScore && <StatusBadge status={status?.wellness_status} />}
        </div>
        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-value">{progress?.data?.length > 0 ? Math.round(progress.data.reduce((s, d) => s + d.score, 0) / progress.data.length) : '—'}</div>
          <div className="stat-label">Average Score</div>
          {progress?.days_completed >= 30 && (
            <button className="btn btn-outline btn-sm" onClick={() => setPage('report')} style={{ marginTop: 6 }}>
              View Report →
            </button>
          )}
        </div>
      </div>

      <div className="grid-2 mb-6">
        {/* Today's Checklist */}
        <div className="card">
          <h2 className="section-title">Today's Check-In</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {checklistItems.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: item.done ? 'rgba(34,197,94,0.08)' : 'var(--bg-glass)',
                  border: `1px solid ${item.done ? 'rgba(34,197,94,0.25)' : 'var(--border)'}`,
                  cursor: item.done ? 'default' : 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onClick={() => !item.done && setPage(item.page)}
              >
                <span style={{ fontSize: 22 }}>{item.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Weight: {item.weight}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {item.done ? (
                    <span style={{ color: 'var(--accent-green)', fontSize: 12, fontWeight: 700 }}>
                      ✓ {item.score !== null && item.score !== undefined ? item.score : ''}
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, color: 'var(--accent-teal)', fontWeight: 600 }}>Start →</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {status?.test1_done && status?.test2_done && (
            <button
              className="btn btn-primary btn-full mt-4"
              onClick={async () => {
                try {
                  await api.computeDailyScore();
                  window.location.reload();
                } catch (e) {
                  alert(e.message);
                }
              }}
            >
              {todayDone ? '✅ Compute Daily Score' : '🔄 Update Score'}
            </button>
          )}
        </div>

        {/* Score Gauge */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h2 className="section-title" style={{ alignSelf: 'flex-start' }}>Today's Wellness Score</h2>
          <ScoreGauge score={todayScore || 0} size={200} />
          {!todayScore && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', marginTop: 16 }}>
              Complete all 3 tests to see your score
            </p>
          )}
        </div>
      </div>

      {/* 30-Day Progress Chart */}
      <div className="card mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="section-title" style={{ marginBottom: 0 }}>30-Day Progress</h2>
          {progress?.days_completed >= 30 && (
            <button className="btn btn-outline btn-sm" onClick={() => setPage('report')}>
              View Full Report →
            </button>
          )}
        </div>
        <LineChart data={progress?.data || []} height={160} />
        <div style={{ display: 'flex', gap: 16, marginTop: 12, justifyContent: 'flex-end' }}>
          {[{ c: '#22c55e', l: '≥75 Optimal' }, { c: '#00d4aa', l: '55-74 Mild' }, { c: '#f59e0b', l: '35-54 Moderate' }, { c: '#f43f5e', l: '<35 High Risk' }].map((item) => (
            <div key={item.l} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, color: 'var(--text-muted)' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.c }} />
              {item.l}
            </div>
          ))}
        </div>
      </div>

      {/* Report CTA */}
      {progress?.days_completed >= 30 && (
        <div className="card-gradient" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 28px', borderRadius: 'var(--radius-xl)' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
              🎉 Your 30-Day Report is Ready!
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              You've completed all 30 days. View your comprehensive mental health diagnosis.
            </p>
          </div>
          <button className="btn btn-primary btn-lg" onClick={() => setPage('report')}>
            View Report →
          </button>
        </div>
      )}

      {/* Weight Legend */}
      <div className="card mt-4" style={{ padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>SCORING WEIGHTS:</span>
          <span style={{ fontSize: 12, color: 'var(--accent-teal)' }}>🧪 Test 1 (Questionnaire) = 40%</span>
          <span style={{ fontSize: 12, color: '#a78bfa' }}>🏃 Test 2 (Lifestyle) = 40%</span>
          <span style={{ fontSize: 12, color: 'var(--accent-amber)' }}>📷 Camera (Face) = 20%</span>
        </div>
      </div>
    </div>
  );
}
