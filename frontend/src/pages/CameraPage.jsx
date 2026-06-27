// src/pages/CameraPage.jsx — Face Emotion Analysis (20%)
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { api } from '../api';
import StepIndicator from '../components/StepIndicator';

const EMOTION_EMOJIS = {
  Happy: '😊', Neutral: '😐', Sad: '😢', Anxious: '😰', Angry: '😠', Stress: '😖', 'Burnout Risk': '😩',
};

const EMOTION_COLORS = {
  Happy: '#22c55e', Neutral: '#00d4aa', Sad: '#3b82f6', Anxious: '#f59e0b', Angry: '#f43f5e', Stress: '#f43f5e', 'Burnout Risk': '#7c3aed',
};

export default function CameraPage({ setPage }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [captured, setCaptured] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [todayStatus, setTodayStatus] = useState(null);

  useEffect(() => {
    api.getTodayStatus().then(setTodayStatus).catch(() => {});
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
      setStream(s);
      setCameraActive(true);
    } catch (err) {
      setCameraError('Camera access denied or not available. You can skip this test.');
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
    setCameraActive(false);
  }, [stream]);

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCaptured(dataUrl);
    stopCamera();
  };

  const retake = () => {
    setCaptured(null);
    setResult(null);
    setError('');
    startCamera();
  };

  const analyzePhoto = async () => {
    if (!captured) return;
    setError('');
    setLoading(true);
    try {
      const res = await api.analyzeface(captured);
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Skip camera — use default neutral
  const skipCamera = () => {
    setPage('summary');
  };

  useEffect(() => {
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [stream]);

  if (result) {
    const dominant = result.dominant_emotion;
    const faceScore = result.face_score;
    const color = EMOTION_COLORS[dominant] || '#00d4aa';
    const emotions = result.emotions || {};

    return (
      <div className="animate-scaleIn" style={{ maxWidth: 640, margin: '0 auto' }}>
        <div className="card" style={{ padding: '40px' }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 72, marginBottom: 8 }}>{EMOTION_EMOJIS[dominant] || '😐'}</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 4 }}>Face Analysis Complete!</h2>
            <div style={{ fontSize: 56, fontWeight: 800, color, fontFamily: 'var(--font-display)', lineHeight: 1, margin: '12px 0 4px' }}>{faceScore}</div>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>/ 100 — Emotional Wellness</div>
            <span style={{ background: `${color}20`, color, border: `1px solid ${color}40`, borderRadius: 'var(--radius-full)', padding: '6px 20px', fontSize: 14, fontWeight: 600 }}>
              Dominant: {dominant}
            </span>
          </div>

          {/* Captured photo */}
          {captured && (
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <img src={captured} alt="Captured" style={{ width: 180, height: 135, objectFit: 'cover', borderRadius: 'var(--radius-lg)', border: `2px solid ${color}` }} />
            </div>
          )}

          {/* Emotion breakdown */}
          <div className="emotion-grid">
            {Object.entries(emotions).map(([emotion, pct]) => (
              <div key={emotion} className="emotion-bubble" style={emotion === dominant ? { borderColor: color, background: `${color}15` } : {}}>
                <div className="emotion-emoji">{EMOTION_EMOJIS[emotion] || '😐'}</div>
                <div className="emotion-name">{emotion}</div>
                <div className="emotion-pct" style={{ color: emotion === dominant ? color : 'var(--accent-teal)' }}>
                  {(pct * 100).toFixed(0)}%
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: 16, margin: '20px 0', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
              This analysis contributes <strong style={{ color: 'var(--accent-amber)' }}>20%</strong> to your daily composite score
            </p>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setPage('summary')}>View Today's Summary →</button>
            <button className="btn btn-ghost" onClick={retake}>📷 Retake Photo</button>
            <button className="btn btn-ghost" onClick={() => setPage('dashboard')}>← Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <StepIndicator currentPage="camera" status={todayStatus} />
      <h1 className="page-title">📷 Camera — Face Emotion Analysis</h1>
      <p className="page-subtitle">Capture your face to detect emotions · Weight: <strong style={{ color: 'var(--accent-amber)' }}>20%</strong></p>

      <div className="card">
        {/* Camera feed */}
        <div className="camera-container">
          {!captured ? (
            <>
              <video ref={videoRef} className="camera-feed" autoPlay playsInline muted />
              {!cameraActive && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: 12, background: 'rgba(6,11,23,0.9)'
                }}>
                  <span style={{ fontSize: 48 }}>📷</span>
                  <p style={{ fontSize: 14, color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 240 }}>
                    Enable your camera to detect your facial emotion
                  </p>
                </div>
              )}
              {cameraActive && (
                <div className="camera-overlay">
                  <div className="camera-guide" />
                </div>
              )}
            </>
          ) : (
            <img src={captured} alt="Captured" className="camera-feed" style={{ transform: 'none' }} />
          )}
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {cameraError && (
          <div className="alert alert-warning mt-4">{cameraError}</div>
        )}

        {error && (
          <div className="alert alert-error mt-4">{error}</div>
        )}

        <div className="camera-controls" style={{ marginTop: 20 }}>
          {!captured && !cameraActive && (
            <button className="btn btn-primary btn-lg" onClick={startCamera}>📷 Start Camera</button>
          )}
          {cameraActive && !captured && (
            <button className="btn btn-primary btn-lg" onClick={capturePhoto}>📸 Capture Photo</button>
          )}
          {captured && !result && (
            <>
              <button className="btn btn-primary btn-lg" onClick={analyzePhoto} disabled={loading}>
                {loading ? '🔍 Analyzing...' : '🔍 Analyze Emotion'}
              </button>
              <button className="btn btn-ghost" onClick={retake}>↺ Retake</button>
            </>
          )}
        </div>

        {/* Instructions */}
        {!cameraActive && !captured && !cameraError && (
          <div style={{ marginTop: 20, padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.8 }}>
              📌 <strong>Tips for best results:</strong><br />
              • Face the camera directly in good lighting<br />
              • Position your face within the circular guide<br />
              • Be natural — this is not a test of appearance
            </p>
          </div>
        )}

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button className="btn btn-ghost btn-sm" onClick={skipCamera}>
            Skip Camera Test (optional) →
          </button>
        </div>
      </div>
    </div>
  );
}
