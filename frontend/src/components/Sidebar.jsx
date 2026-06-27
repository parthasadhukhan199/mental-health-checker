// src/components/Sidebar.jsx
import React from 'react';
import { useAuth } from '../AuthContext';

const NAV_ITEMS = [
  { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
  { id: 'test1', icon: '🧪', label: 'Test 1 — Questionnaire' },
  { id: 'test2', icon: '🏃', label: 'Test 2 — Lifestyle' },
  { id: 'camera', icon: '📷', label: 'Camera Analysis' },
  { id: 'summary', icon: '📊', label: "Today's Summary" },
  { id: 'report', icon: '📋', label: '30-Day Report' },
];

export default function Sidebar({ page, setPage, streak, isOpen, onClose }) {
  const { user, logout } = useAuth();

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">🧠</div>
        <div>
          <div className="logo-text">MindPulse</div>
          <div className="logo-tagline">Mental Wellness Platform</div>
        </div>
        {/* Mobile close button */}
        <button
          className="sidebar-close-btn"
          onClick={onClose}
          title="Close menu"
        >
          ✕
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Navigation</div>
        {NAV_ITEMS.map((item) => (
          <div
            key={item.id}
            id={`nav-${item.id}`}
            className={`nav-item ${page === item.id ? 'active' : ''}`}
            onClick={() => setPage(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.id === 'report' && streak >= 30 && (
              <span className="badge badge-green" style={{ marginLeft: 'auto', fontSize: 10 }}>Ready!</span>
            )}
          </div>
        ))}
      </nav>

      {/* Streak indicator */}
      {streak > 0 && (
        <div style={{ padding: '0 12px 12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(245,158,11,0.05))',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}>
            <span style={{ fontSize: 20 }}>🔥</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#f59e0b' }}>{streak}-Day Streak!</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Keep it up — {Math.max(0, 30 - streak)} days to go</div>
            </div>
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">
            {(user?.username || 'G')[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.username || 'Guest'}
            </div>
            <div className="user-streak">🔥 {streak} day streak</div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={logout}
            title="Sign out"
            style={{ padding: '4px 8px', fontSize: 14 }}
          >
            ⏏
          </button>
        </div>
      </div>
    </div>
  );
}
