// src/pages/Test1Page.jsx — PHQ-9 Style Mental Health Questionnaire (40%)
import React, { useState, useEffect } from 'react';
import { api } from '../api';
import StepIndicator from '../components/StepIndicator';

const QUESTIONS = [
  {
    id: 'growing_stress',
    num: 1,
    text: 'Over the past 2 weeks, how often have you been feeling stressed or under pressure?',
    options: [
      { value: 'No', label: 'Not at all', emoji: '😊' },
      { value: 'Maybe', label: 'Sometimes', emoji: '😐' },
      { value: 'Yes', label: 'Most of the time', emoji: '😟' },
    ],
  },
  {
    id: 'mood_swings',
    num: 2,
    text: 'How severe have your mood swings been recently?',
    options: [
      { value: 'Low', label: 'Low — mostly stable', emoji: '🟢' },
      { value: 'Medium', label: 'Medium — noticeable changes', emoji: '🟡' },
      { value: 'High', label: 'High — very unpredictable', emoji: '🔴' },
    ],
  },
  {
    id: 'coping_struggles',
    num: 3,
    text: 'Are you struggling to cope with day-to-day challenges?',
    options: [
      { value: false, label: 'No, managing well', emoji: '💪' },
      { value: true, label: 'Yes, finding it hard', emoji: '😓' },
    ],
  },
  {
    id: 'work_interest',
    num: 4,
    text: 'How is your interest or motivation for work / studies lately?',
    options: [
      { value: 'Yes', label: 'Good — feeling engaged', emoji: '🚀' },
      { value: 'Maybe', label: 'Variable — depends on the day', emoji: '🤔' },
      { value: 'No', label: 'Low — hard to focus', emoji: '😴' },
    ],
  },
  {
    id: 'social_weakness',
    num: 5,
    text: 'Have you been withdrawing from social interactions or feeling lonely?',
    options: [
      { value: 'No', label: 'No, socially active', emoji: '🤝' },
      { value: 'Maybe', label: 'Somewhat withdrawn', emoji: '😶' },
      { value: 'Yes', label: 'Yes, very isolated', emoji: '🚪' },
    ],
  },
  {
    id: 'mental_health_history',
    num: 6,
    text: 'Do you have a personal history of mental health conditions (depression, anxiety, etc.)?',
    options: [
      { value: false, label: 'No history', emoji: '✅' },
      { value: true, label: 'Yes, have had issues before', emoji: '📋' },
    ],
  },
  {
    id: 'changes_habits',
    num: 7,
    text: 'Have you noticed significant changes in your daily habits (eating, sleeping, routines)?',
    options: [
      { value: 'No', label: 'No notable changes', emoji: '🟢' },
      { value: 'Maybe', label: 'Some minor changes', emoji: '🟡' },
      { value: 'Yes', label: 'Major habit disruptions', emoji: '🔴' },
    ],
  },
  {
    id: 'family_history',
    num: 8,
    text: 'Does anyone in your immediate family have a history of mental health conditions?',
    options: [
      { value: false, label: 'No family history', emoji: '🏠' },
      { value: true, label: 'Yes, in the family', emoji: '👨‍👩‍👧' },
    ],
  },
  {
    id: 'days_indoors',
    num: 9,
    text: 'How often do you go outside / leave your home?',
    options: [
      { value: 'Go out Every day', label: 'Every day', emoji: '🌤️' },
      { value: '1-14 days', label: '1–14 days a month', emoji: '🌥️' },
      { value: '15-30 days', label: 'Rarely go out', emoji: '🌧️' },
      { value: '31-60 days', label: 'Very rarely (1–2 months)', emoji: '⛈️' },
      { value: 'More than 2 months', label: 'Mostly stay indoors', emoji: '🏠' },
    ],
  },
];

const PROFILE_QUESTIONS = [
  {
    id: 'gender',
    label: 'Gender',
    options: [
      { value: 'Male', label: 'Male' },
      { value: 'Female', label: 'Female' },
    ],
  },
  {
    id: 'occupation',
    label: 'Occupation',
    options: [
      { value: 'Corporate', label: 'Corporate/Office' },
      { value: 'Student', label: 'Student' },
      { value: 'Business', label: 'Business' },
      { value: 'Housewife', label: 'Housewife' },
      { value: 'Others', label: 'Others' },
    ],
  },
];

export default function Test1Page({ setPage }) {
  const [answers, setAnswers] = useState({
    gender: 'Male',
    occupation: 'Corporate',
    self_employed: false,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [todayStatus, setTodayStatus] = useState(null);

  useEffect(() => {
    api.getTodayStatus().then(setTodayStatus).catch(() => {});
  }, []);

  const set = (k, v) => setAnswers((prev) => ({ ...prev, [k]: v }));

  const allAnswered = QUESTIONS.every((q) => answers[q.id] !== undefined);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await api.submitTest1(answers);
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    const scoreColor = result.test1_score >= 75 ? '#22c55e' : result.test1_score >= 55 ? '#00d4aa' : result.test1_score >= 35 ? '#f59e0b' : '#f43f5e';
    return (
      <div className="animate-scaleIn" style={{ maxWidth: 600, margin: '0 auto' }}>
        <div className="card" style={{ textAlign: 'center', padding: '48px 40px' }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>
            {result.test1_score >= 75 ? '😊' : result.test1_score >= 55 ? '😐' : result.test1_score >= 35 ? '😔' : '😟'}
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 8 }}>Test 1 Complete!</h2>
          <div style={{ fontSize: 64, fontWeight: 800, color: scoreColor, fontFamily: 'var(--font-display)', lineHeight: 1, margin: '16px 0' }}>
            {result.test1_score}
          </div>
          <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 8 }}>/ 100 — Wellness Score</div>
          <span className={`badge ${result.risk_level === 'Low Risk' ? 'badge-green' : result.risk_level === 'Mild Risk' ? 'badge-teal' : result.risk_level === 'Moderate Risk' ? 'badge-amber' : 'badge-rose'}`} style={{ fontSize: 13, padding: '6px 16px', marginBottom: 24 }}>
            {result.risk_level}
          </span>
          <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 24, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>This score contributes <strong style={{ color: 'var(--accent-teal)' }}>40%</strong> to your daily composite score</p>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setPage('test2')}>Next: Lifestyle Test →</button>
            <button className="btn btn-ghost" onClick={() => setPage('dashboard')}>← Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <StepIndicator currentPage="test1" status={todayStatus} />
      <h1 className="page-title">🧪 Test 1 — Mental Health Questionnaire</h1>
      <p className="page-subtitle">9 questions based on clinical mental health indicators · Weight: <strong style={{ color: 'var(--accent-teal)' }}>40%</strong></p>

      {/* Progress */}
      <div style={{ marginBottom: 28 }}>
        <div className="flex justify-between items-center mb-4" style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {QUESTIONS.filter((q) => answers[q.id] !== undefined).length} / {QUESTIONS.length} answered
          </span>
          <span style={{ fontSize: 12, color: 'var(--accent-teal)' }}>
            {Math.round((QUESTIONS.filter((q) => answers[q.id] !== undefined).length / QUESTIONS.length) * 100)}%
          </span>
        </div>
        <div className="progress-bar-wrap">
          <div
            className="progress-bar-fill"
            style={{ width: `${(QUESTIONS.filter((q) => answers[q.id] !== undefined).length / QUESTIONS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Profile questions */}
      <div className="card mb-4">
        <div className="question-num">Profile</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          {PROFILE_QUESTIONS.map((pq) => (
            <div key={pq.id}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>{pq.label}</div>
              <div className="choice-grid" style={{ gridTemplateColumns: `repeat(${pq.options.length}, 1fr)` }}>
                {pq.options.map((o) => (
                  <div
                    key={o.value}
                    className={`choice-option ${answers[pq.id] === o.value ? 'selected' : ''}`}
                    onClick={() => set(pq.id, o.value)}
                  >
                    {o.label}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main questions */}
      {QUESTIONS.map((q) => (
        <div key={q.id} className="question-card">
          <div className="question-num">Question {q.num} / {QUESTIONS.length}</div>
          <div className="question-text">{q.text}</div>
          <div className="choice-grid">
            {q.options.map((o) => (
              <div
                key={String(o.value)}
                className={`choice-option ${answers[q.id] === o.value ? 'selected' : ''}`}
                onClick={() => set(q.id, o.value)}
              >
                <span>{o.emoji}</span>
                <span>{o.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {error && <div className="alert alert-error">{error}</div>}

      <button
        className="btn btn-primary btn-full btn-lg"
        style={{ marginTop: 8 }}
        disabled={!allAnswered || loading}
        onClick={submit}
      >
        {loading ? '⌛ Analyzing...' : `Submit Test 1 →`}
      </button>
    </div>
  );
}
