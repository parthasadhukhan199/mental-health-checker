// src/App.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import Test1Page from './pages/Test1Page';
import Test2Page from './pages/Test2Page';
import CameraPage from './pages/CameraPage';
import SummaryPage from './pages/SummaryPage';
import ReportPage from './pages/ReportPage';
import Sidebar from './components/Sidebar';
import { api } from './api';

export default function App() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [streak, setStreak] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (user) {
      api.getProgress()
        .then((p) => setStreak(p?.streak || 0))
        .catch(() => {});
    }
  }, [user]);

  // Close sidebar on page change (mobile)
  const navigate = (p) => {
    setPage(p);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <div className="loading-spinner" />
        <p className="loading-text">Loading MindPulse...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage setPage={navigate} />;
      case 'test1': return <Test1Page setPage={navigate} />;
      case 'test2': return <Test2Page setPage={navigate} />;
      case 'camera': return <CameraPage setPage={navigate} />;
      case 'summary': return <SummaryPage setPage={navigate} />;
      case 'report': return <ReportPage setPage={navigate} />;
      default: return <DashboardPage setPage={navigate} />;
    }
  };

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        page={page}
        setPage={navigate}
        streak={streak}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="main-content">
        {/* Mobile top bar */}
        <div className="mobile-topbar">
          <button
            className="btn btn-ghost btn-sm hamburger-btn"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>
          <span className="mobile-logo-text">🧠 MindPulse</span>
          <div style={{ width: 36 }} />
        </div>

        {renderPage()}
      </main>
    </div>
  );
}
