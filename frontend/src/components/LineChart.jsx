// src/components/LineChart.jsx
import React from 'react';

function getColor(score) {
  if (score >= 75) return '#22c55e';
  if (score >= 55) return '#00d4aa';
  if (score >= 35) return '#f59e0b';
  return '#f43f5e';
}

export default function LineChart({ data = [], height = 140 }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        No data yet — complete your first check-in!
      </div>
    );
  }

  const width = 600;
  const paddingX = 32;
  const paddingY = 20;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const scores = data.map((d) => d.score);
  const minS = Math.max(0, Math.min(...scores) - 10);
  const maxS = Math.min(100, Math.max(...scores) + 10);

  const toX = (i) => paddingX + (i / (data.length - 1 || 1)) * chartW;
  const toY = (s) => paddingY + chartH - ((s - minS) / (maxS - minS || 1)) * chartH;

  const points = data.map((d, i) => [toX(i), toY(d.score)]);

  // Build smooth path
  let pathD = '';
  let areaD = '';
  points.forEach(([x, y], i) => {
    if (i === 0) {
      pathD = `M ${x} ${y}`;
      areaD = `M ${x} ${paddingY + chartH} L ${x} ${y}`;
    } else {
      const [px, py] = points[i - 1];
      const cpx = (px + x) / 2;
      pathD += ` C ${cpx} ${py}, ${cpx} ${y}, ${x} ${y}`;
      areaD += ` C ${cpx} ${py}, ${cpx} ${y}, ${x} ${y}`;
    }
  });
  areaD += ` L ${points[points.length - 1][0]} ${paddingY + chartH} Z`;

  return (
    <div className="chart-container">
      <svg viewBox={`0 0 ${width} ${height}`} className="chart-line-svg" style={{ height }}>
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00d4aa" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#00d4aa" stopOpacity="0" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Grid lines */}
        {[25, 50, 75].map((v) => (
          <g key={v}>
            <line
              x1={paddingX} y1={toY(v)} x2={width - paddingX} y2={toY(v)}
              stroke="rgba(255,255,255,0.05)" strokeWidth={1} strokeDasharray="4,4"
            />
            <text x={paddingX - 4} y={toY(v) + 4} fontSize={9} fill="rgba(100,116,139,0.8)" textAnchor="end">{v}</text>
          </g>
        ))}

        {/* Area fill */}
        <path d={areaD} fill="url(#lineGrad)" />

        {/* Line */}
        <path d={pathD} fill="none" stroke="#00d4aa" strokeWidth={2.5} strokeLinecap="round" filter="url(#glow)" />

        {/* Data points */}
        {points.map(([x, y], i) => (
          <circle
            key={i} cx={x} cy={y} r={4}
            fill={getColor(data[i].score)}
            stroke="var(--bg-primary)"
            strokeWidth={2}
            style={{ filter: `drop-shadow(0 0 4px ${getColor(data[i].score)})` }}
          />
        ))}

        {/* X-axis labels (every 5 days or so) */}
        {data.map((d, i) => {
          if (data.length <= 10 || i % Math.ceil(data.length / 10) === 0 || i === data.length - 1) {
            return (
              <text key={i} x={toX(i)} y={height - 2} fontSize={9} fill="rgba(100,116,139,0.8)" textAnchor="middle">
                {d.date?.slice(5) || `D${i + 1}`}
              </text>
            );
          }
          return null;
        })}
      </svg>
    </div>
  );
}
