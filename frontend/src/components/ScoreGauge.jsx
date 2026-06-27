// src/components/ScoreGauge.jsx
import React, { useEffect, useState } from 'react';

function getScoreColor(score) {
  if (score >= 75) return '#22c55e';
  if (score >= 55) return '#00d4aa';
  if (score >= 35) return '#f59e0b';
  return '#f43f5e';
}

function getStatusLabel(score) {
  if (score >= 75) return 'Optimal Wellness';
  if (score >= 55) return 'Mild Stress';
  if (score >= 35) return 'Moderate Risk';
  return 'High Risk';
}

export default function ScoreGauge({ score = 0, size = 200, animated = true }) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (!animated) { setDisplayScore(score); return; }
    let start = 0;
    const target = score;
    const duration = 1200;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [score, animated]);

  const radius = (size - 20) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - displayScore / 100);
  const color = getScoreColor(displayScore);

  return (
    <div className="gauge-container">
      <svg width={size} height={size} className="gauge-svg">
        {/* Background track */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={10}
        />
        {/* Glow effect */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: 'stroke-dashoffset 0.05s ease' }}
          opacity={0.3}
        />
        {/* Main arc */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dashoffset 0.05s ease, stroke 0.5s ease' }}
        />
        {/* Score text */}
        <text x={cx} y={cy - 8} textAnchor="middle" fontSize="32" fontWeight="800" fontFamily="'Space Grotesk', sans-serif" fill={color}>
          {displayScore}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fontSize="11" fill="rgba(148,163,184,0.8)" fontFamily="Inter, sans-serif">
          / 100
        </text>
      </svg>
      <div className="gauge-label">
        <span style={{ color, fontWeight: 600, fontSize: 13 }}>{getStatusLabel(displayScore)}</span>
      </div>
    </div>
  );
}
