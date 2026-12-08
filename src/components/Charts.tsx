import React, { useState } from 'react';
import {
  CompetencyGapMetrics,
  DepartmentCalibrationMetric,
  EmployeeTrendAnalysis,
  EvidenceStrength,
  FeedbackRecord,
} from '../types/hr';

// 1. Grouped Competency Bar Chart (Self vs Peer vs Manager vs Direct Report)
export const CompetencyGroupedBarChart: React.FC<{ metrics: CompetencyGapMetrics[] }> = ({ metrics }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (metrics.length === 0) {
    return <div className="py-12 text-center text-sm text-slate-500">No competency metrics match the active filters.</div>;
  }

  const width = 680;
  const height = 280;
  const pad = { top: 24, right: 20, bottom: 56, left: 36 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const groupW = plotW / metrics.length;
  const barW = Math.min(14, (groupW - 14) / 4);

  const seriesColors = [
    { key: 'selfAvg' as const, label: 'Self', color: '#0F172A' },
    { key: 'peerAvg' as const, label: 'Peer', color: '#2563EB' },
    { key: 'managerAvg' as const, label: 'Manager', color: '#0D9488' },
    { key: 'directReportAvg' as const, label: 'Direct Report', color: '#D97706' },
  ];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-4 mb-3 text-xs text-slate-600">
        {seriesColors.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: s.color }} />
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <div className="relative overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[520px] h-auto select-none">
          {[1, 2, 3, 4, 5].map((tick) => {
            const y = pad.top + plotH - (tick / 5) * plotH;
            return (
              <g key={tick}>
                <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                  {tick}
                </text>
              </g>
            );
          })}

          {metrics.map((m, idx) => {
            const gx = pad.left + idx * groupW + (groupW - barW * 4 - 6) / 2;
            const shortLabel = m.competencyName.length > 16 ? m.competencyName.slice(0, 15) + '…' : m.competencyName;
            return (
              <g
                key={m.competencyName}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {hoveredIdx === idx && (
                  <rect
                    x={pad.left + idx * groupW + 2}
                    y={pad.top}
                    width={groupW - 4}
                    height={plotH}
                    fill="#F1F5F9"
                    rx={4}
                  />
                )}
                {seriesColors.map((s, sIdx) => {
                  const val = m[s.key];
                  if (val === null) return null;
                  const bh = (val / 5) * plotH;
                  const bx = gx + sIdx * (barW + 2);
                  const by = pad.top + plotH - bh;
                  return (
                    <rect
                      key={s.key}
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      fill={s.color}
                      rx={2}
                    />
                  );
                })}
                <text
                  x={pad.left + idx * groupW + groupW / 2}
                  y={height - 28}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px]"
                >
                  {shortLabel}
                </text>
                <text
                  x={pad.left + idx * groupW + groupW / 2}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  Ext {m.externalAvg ?? '—'}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && metrics[hoveredIdx] && (
          <div className="mt-2 px-3 py-2 bg-slate-900 text-white text-xs rounded flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">{metrics[hoveredIdx].competencyName}</span>
            <span className="font-mono tabular-nums">
              Self: {metrics[hoveredIdx].selfAvg ?? '—'} · Peer: {metrics[hoveredIdx].peerAvg ?? '—'} · Mgr:{' '}
              {metrics[hoveredIdx].managerAvg ?? '—'} · DR: {metrics[hoveredIdx].directReportAvg ?? '—'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// 2. Competency 360 Radar Chart (Self vs External)
export const CompetencyRadarChart: React.FC<{ metrics: CompetencyGapMetrics[] }> = ({ metrics }) => {
  if (metrics.length < 3) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Radar visualization requires at least 3 competencies in the active filter.
      </div>
    );
  }

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 96;
  const n = metrics.length;

  const pointAt = (idx: number, val: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const r = (Math.max(0, Math.min(5, val)) / 5) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const extPolygon = metrics
    .map((m, i) => {
      const p = pointAt(i, m.externalAvg ?? 0);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  const selfPolygon = metrics
    .map((m, i) => {
      const p = pointAt(i, m.selfAvg ?? 0);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-5 mb-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-600 inline-block" />
          <span>External 360° Avg</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-slate-900 inline-block border-b border-dashed" />
          <span>Self Assessment</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] h-auto">
        {[1, 2, 3, 4, 5].map((ring) => {
          const pts = metrics
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return <polygon key={ring} points={pts} fill="none" stroke="#E2E8F0" strokeWidth={1} />;
        })}
        {metrics.map((m, i) => {
          const outer = pointAt(i, 5);
          const lbl = pointAt(i, 5.85);
          const short = m.competencyName.split(' ')[0];
          return (
            <g key={m.competencyName}>
              <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#E2E8F0" strokeWidth={1} />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 text-[9.5px] font-medium"
              >
                {short}
              </text>
            </g>
          );
        })}
        <polygon points={extPolygon} fill="rgba(37, 99, 235, 0.16)" stroke="#2563EB" strokeWidth={2} />
        <polygon points={selfPolygon} fill="none" stroke="#0F172A" strokeWidth={1.75} strokeDasharray="4 3" />
        {metrics.map((m, i) => {
          const p = pointAt(i, m.externalAvg ?? 0);
          return <circle key={m.competencyName} cx={p.x} cy={p.y} r={3} fill="#2563EB" />;
        })}
      </svg>
    </div>
  );
};

// 3. Blind Spot vs Hidden Strength Matrix (Self vs External)
export const BlindSpotMatrixChart: React.FC<{ metrics: CompetencyGapMetrics[] }> = ({ metrics }) => {
  const [hoverItem, setHoverItem] = useState<CompetencyGapMetrics | null>(null);
  const valid = metrics.filter((m) => m.selfAvg !== null && m.externalAvg !== null);

  if (valid.length === 0) {
    return <div className="py-12 text-center text-sm text-slate-500">Requires both Self and External ratings to plot perception gaps.</div>;
  }

  const size = 320;
  const pad = 42;
  const plot = size - pad * 2;
  const toX = (selfVal: number) => pad + ((selfVal - 1) / 4) * plot;
  const toY = (extVal: number) => pad + plot - ((extVal - 1) / 4) * plot;

  return (
    <div className="flex flex-col items-center w-full">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[330px] h-auto select-none">
        {/* Diagonal Parity Line (Self = External) */}
        <line x1={toX(1)} y1={toY(1)} x2={toX(5)} y2={toY(5)} stroke="#94A3B8" strokeDasharray="4 4" strokeWidth={1.25} />
        {/* Blind Spot Zone label (bottom-right: high self, lower ext) */}
        <text x={size - pad - 4} y={size - pad - 8} textAnchor="end" className="fill-amber-700 text-[9px] font-medium">
          Blind Spot Zone (Self &gt; Ext)
        </text>
        {/* Hidden Strength Zone label (top-left: lower self, higher ext) */}
        <text x={pad + 4} y={pad + 12} textAnchor="start" className="fill-emerald-700 text-[9px] font-medium">
          Hidden Strength Zone (Ext &gt; Self)
        </text>

        {/* Axes */}
        <line x1={pad} y1={size - pad} x2={size - pad} y2={size - pad} stroke="#CBD5E1" />
        <line x1={pad} y1={pad} x2={pad} y2={size - pad} stroke="#CBD5E1" />
        {[1, 2, 3, 4, 5].map((t) => (
          <g key={t}>
            <text x={toX(t)} y={size - pad + 14} textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
              {t}
            </text>
            <text x={pad - 10} y={toY(t) + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
              {t}
            </text>
          </g>
        ))}

        <text x={size / 2} y={size - 6} textAnchor="middle" className="fill-slate-500 text-[10px]">
          Self-Assessment Rating
        </text>
        <text
          x={12}
          y={size / 2}
          textAnchor="middle"
          transform={`rotate(-90 12 ${size / 2})`}
          className="fill-slate-500 text-[10px]"
        >
          External 360° Average
        </text>

        {valid.map((m) => {
          const cx = toX(m.selfAvg!);
          const cy = toY(m.externalAvg!);
          const color =
            m.classification === 'Blind Spot'
              ? '#D97706'
              : m.classification === 'Hidden Strength'
                ? '#16A34A'
                : m.classification === 'Development Opportunity'
                  ? '#DC2626'
                  : '#2563EB';
          return (
            <circle
              key={m.competencyName}
              cx={cx}
              cy={cy}
              r={hoverItem?.competencyName === m.competencyName ? 7 : 5.5}
              fill={color}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              className="cursor-pointer"
              onMouseEnter={() => setHoverItem(m)}
              onMouseLeave={() => setHoverItem(null)}
            />
          );
        })}
      </svg>
      {hoverItem ? (
        <div className="w-full mt-1 px-2.5 py-1.5 bg-slate-900 text-white text-xs rounded flex items-center justify-between">
          <span className="truncate">{hoverItem.competencyName}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">
            Self {hoverItem.selfAvg} vs Ext {hoverItem.externalAvg} ({hoverItem.classification})
          </span>
        </div>
      ) : (
        <div className="text-[11px] text-slate-500 mt-1">Hover a point to inspect Self vs External alignment</div>
      )}
    </div>
  );
};

// 4. Reviewer Rating Distribution Bar Chart
export const RatingDistributionChart: React.FC<{ records: FeedbackRecord[] }> = ({ records }) => {
  const counts = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    external: records.filter((r) => r.reviewerType !== 'Self' && Math.round(r.competencyRating) === rating).length,
    self: records.filter((r) => r.reviewerType === 'Self' && Math.round(r.competencyRating) === rating).length,
  }));
  const maxCount = Math.max(1, ...counts.map((c) => c.external + c.self));

  return (
    <div className="space-y-3">
      {counts.map((c) => {
        const total = c.external + c.self;
        const extPct = (c.external / maxCount) * 100;
        const selfPct = (c.self / maxCount) * 100;
        return (
          <div key={c.rating} className="flex items-center gap-3 text-xs">
            <span className="w-12 font-mono text-slate-600 tabular-nums shrink-0">{c.rating}.0 ★</span>
            <div className="flex-1 h-5 bg-slate-100 rounded-sm overflow-hidden flex">
              <div
                style={{ width: `${extPct}%` }}
                className="bg-blue-600 h-full transition-all"
                title={`External: ${c.external}`}
              />
              <div
                style={{ width: `${selfPct}%` }}
                className="bg-slate-800 h-full transition-all"
                title={`Self: ${c.self}`}
              />
            </div>
            <span className="w-16 text-right font-mono text-slate-700 tabular-nums shrink-0">
              {total} ({c.external}E/{c.self}S)
            </span>
          </div>
        );
      })}
      <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-blue-600 inline-block rounded-xs" /> External Reviewers
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-slate-800 inline-block rounded-xs" /> Self-Assessment
        </span>
      </div>
    </div>
  );
};

// 5. Department Appraisal Calibration Chart
export const DepartmentCalibrationChart: React.FC<{ departments: DepartmentCalibrationMetric[] }> = ({
  departments,
}) => {
  if (departments.length === 0) {
    return <div className="py-8 text-center text-sm text-slate-500">No department data available.</div>;
  }

  return (
    <div className="space-y-3">
      {departments.map((d) => {
        const pct = (d.avgExternalRating / 5) * 100;
        const barColor =
          d.calibrationSignal === 'Above Org Mean (+0.35)'
            ? 'bg-emerald-600'
            : d.calibrationSignal === 'Below Org Mean (-0.35)'
              ? 'bg-amber-600'
              : 'bg-blue-600';
        return (
          <div key={d.department} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-800">{d.department}</span>
              <span className="font-mono tabular-nums text-slate-600">
                Ext {d.avgExternalRating}/5 · Self {d.avgSelfRating}/5 · SD {d.ratingStdDev} ({d.employeeCount} emp)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
              <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

// 6. Performance Trend Chart (Previous vs Current Period)
export const TrendComparisonChart: React.FC<{ trend: EmployeeTrendAnalysis }> = ({ trend }) => {
  if (!trend.hasHistoricalData || trend.competencyTrends.length === 0) {
    return (
      <div className="p-6 border border-slate-200 bg-slate-50 rounded text-sm text-slate-600">
        <p className="font-medium text-slate-800 mb-1">Historical Trend Unavailable</p>
        <p>{trend.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
        <span>
          Comparing <strong className="text-slate-700">{trend.previousPeriodOverall}</strong> ({trend.competencyTrends[0].previousPeriod}) →{' '}
          <strong className="text-slate-700">{trend.currentPeriodOverall}</strong> ({trend.competencyTrends[0].currentPeriod})
        </span>
        <span className="font-mono tabular-nums text-slate-700">
          Net Delta: {trend.overallDelta !== null && trend.overallDelta >= 0 ? `+${trend.overallDelta}` : trend.overallDelta}
        </span>
      </div>
      {trend.competencyTrends.map((t) => {
        const badgeColor =
          t.status === 'Improving'
            ? 'text-emerald-700'
            : t.status === 'Declining'
              ? 'text-red-700'
              : 'text-slate-600';
        return (
          <div key={t.competencyName} className="grid grid-cols-12 items-center gap-2 text-xs py-1">
            <div className="col-span-5 text-slate-800 truncate" title={t.competencyName}>
              {t.competencyName}
            </div>
            <div className="col-span-4 flex items-center gap-2">
              <div className="flex-1 h-2 bg-slate-100 rounded-sm relative overflow-hidden">
                <div
                  className="absolute top-0 left-0 h-full bg-slate-400 opacity-50"
                  style={{ width: `${(t.previousScore / 5) * 100}%` }}
                />
                <div
                  className="absolute top-0 left-0 h-full bg-blue-600 opacity-85"
                  style={{ width: `${(t.currentScore / 5) * 100}%` }}
                />
              </div>
            </div>
            <div className="col-span-3 text-right font-mono tabular-nums">
              <span className="text-slate-500">{t.previousScore}→</span>
              <span className="text-slate-900 font-medium">{t.currentScore}</span>{' '}
              <span className={badgeColor}>
                ({t.delta >= 0 ? `+${t.delta}` : t.delta})
                {t.suddenChange ? ' !' : ''}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// 7. Evidence Strength Distribution
export const EvidenceStrengthChart: React.FC<{ strengths: EvidenceStrength[] }> = ({ strengths }) => {
  const tiers: { label: EvidenceStrength; color: string }[] = [
    { label: 'Strong Evidence', color: 'bg-emerald-600' },
    { label: 'Moderate Evidence', color: 'bg-blue-600' },
    { label: 'Weak Evidence', color: 'bg-amber-600' },
    { label: 'Insufficient Evidence', color: 'bg-red-600' },
  ];
  const total = Math.max(1, strengths.length);

  return (
    <div className="space-y-3">
      {tiers.map((t) => {
        const count = strengths.filter((s) => s === t.label).length;
        const pct = Math.round((count / total) * 100);
        return (
          <div key={t.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-700 font-medium">{t.label}</span>
              <span className="font-mono tabular-nums text-slate-600">
                {count} ({pct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-sm overflow-hidden">
              <div className={`h-full ${t.color}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
