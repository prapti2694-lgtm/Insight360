import React from 'react';
import { EmployeeAnalysis, ReviewerReliabilityMetric } from '../types/hr';
import { CompetencyGroupedBarChart, CompetencyRadarChart, TrendComparisonChart } from '../components/Charts';
import { Info } from 'lucide-react';

interface Props {
  employee: EmployeeAnalysis | null;
  allEmployees: EmployeeAnalysis[];
  reviewerReliability: ReviewerReliabilityMetric[];
  onSelectEmployee: (id: string) => void;
}

export const EmployeeProfileView: React.FC<Props> = ({
  employee,
  allEmployees,
  reviewerReliability,
  onSelectEmployee,
}) => {
  if (!employee) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
        Select an employee or clear active filters to inspect 360° ratings, trends, and reviewer reliability.
      </div>
    );
  }

  const empReviewerIds = new Set(employee.records.map((r) => r.reviewerId));
  const empReviewers = reviewerReliability.filter((rr) => empReviewerIds.has(rr.reviewerId));

  const formatInr = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="space-y-6">
      {/* Employee Header & Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-mono">{employee.employeeId}</span>
            <span aria-hidden="true">·</span>
            <span>{employee.department}</span>
            <span aria-hidden="true">·</span>
            <span>{employee.workLocation}</span>
            <span aria-hidden="true">·</span>
            <span>{employee.experienceYears} yrs experience</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatInr(employee.annualCtcInr)} CTC</span>
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            {employee.employeeName} — {employee.designation}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            External 360° Score:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{employee.overallExternalScore}/5</strong> · Self Score:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{employee.overallSelfScore ?? 'N/A'}/5</strong> · Source Coverage:{' '}
            <strong className="font-mono tabular-nums text-slate-900">{employee.feedbackCoveragePct}%</strong> · Priority:{' '}
            <strong className="text-slate-900">{employee.developmentPriority}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">Employee:</label>
          <select
            value={employee.employeeId}
            onChange={(e) => onSelectEmployee(e.target.value)}
            className="text-xs border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900 font-medium"
          >
            {allEmployees.map((emp) => (
              <option key={emp.employeeId} value={emp.employeeId}>
                {emp.employeeName} ({emp.employeeId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">360° Source Rating Comparison</h3>
          <p className="text-xs text-slate-500 mb-4">Transparent source averages by competency</p>
          <CompetencyGroupedBarChart metrics={employee.competencyMetrics} />
        </div>
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">Individual 360° Radar</h3>
          <p className="text-xs text-slate-500 mb-3">Self vs External profile shape</p>
          <CompetencyRadarChart metrics={employee.competencyMetrics} />
        </div>
      </div>

      {/* Advanced Rating Gap Analyzer Table */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">Advanced 360-Degree Rating Gap Analyzer</h3>
          <p className="text-xs text-slate-500">
            Positive Self−External gaps (&ge; +0.8) indicate Blind Spots; negative gaps (&le; −0.8) indicate Hidden Strengths. Rating differences prompt dialogue—not automatic conclusions of bias or poor performance.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Competency</th>
                <th className="py-2 px-2 font-medium text-right">Self</th>
                <th className="py-2 px-2 font-medium text-right">Peer</th>
                <th className="py-2 px-2 font-medium text-right">Mgr</th>
                <th className="py-2 px-2 font-medium text-right">DR</th>
                <th className="py-2 px-2 font-medium text-right">Ext Avg</th>
                <th className="py-2 px-2 font-medium text-right">Self−Peer</th>
                <th className="py-2 px-2 font-medium text-right">Self−Mgr</th>
                <th className="py-2 px-2 font-medium text-right">Peer−Mgr</th>
                <th className="py-2 px-2 font-medium text-right">Agreement</th>
                <th className="py-2 pl-3 font-medium">Pattern</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employee.competencyMetrics.map((m) => (
                <tr key={m.competencyName} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{m.competencyName}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.selfAvg ?? '—'}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.peerAvg ?? '—'}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.managerAvg ?? '—'}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.directReportAvg ?? '—'}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {m.externalAvg ?? '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {m.selfVsPeerGap !== null ? (m.selfVsPeerGap >= 0 ? `+${m.selfVsPeerGap}` : m.selfVsPeerGap) : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {m.selfVsManagerGap !== null
                      ? m.selfVsManagerGap >= 0
                        ? `+${m.selfVsManagerGap}`
                        : m.selfVsManagerGap
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {m.peerVsManagerGap !== null
                      ? m.peerVsManagerGap >= 0
                        ? `+${m.peerVsManagerGap}`
                        : m.peerVsManagerGap
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{m.reviewerAgreement}%</td>
                  <td className="py-2.5 pl-3 font-medium text-slate-800">{m.classification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Trend & Reviewer Reliability Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">Performance Trend Analysis</h3>
          <p className="text-xs text-slate-500 mb-4">
            Compares prior vs current appraisal cycles. Sudden changes (&ge; 1.0 pt) are marked with (!).
          </p>
          <TrendComparisonChart trend={employee.trendAnalysis} />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">Reviewer Reliability & Consistency</h3>
          <p className="text-xs text-slate-500 mb-4">
            Statistical dispersion across external raters for {employee.employeeName}. Indicators prompt human review—never automated bias labels.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-medium">Reviewer</th>
                  <th className="py-2 px-2 font-medium">Type</th>
                  <th className="py-2 px-2 font-medium text-right">N</th>
                  <th className="py-2 px-2 font-medium text-right">Avg</th>
                  <th className="py-2 px-2 font-medium text-right">SD</th>
                  <th className="py-2 pl-2 font-medium">Pattern Indicator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {empReviewers.map((rr) => (
                  <tr key={rr.reviewerId}>
                    <td className="py-2 pr-2 font-mono text-slate-700">{rr.reviewerId}</td>
                    <td className="py-2 px-2 text-slate-600">{rr.reviewerType}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{rr.responsesSubmitted}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{rr.avgRatingGiven}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{rr.ratingStdDev}</td>
                    <td className="py-2 pl-2 text-slate-800">{rr.patternIndicator}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
            <span>
              Limitation: Small per-reviewer sample sizes (e.g., 2–6 ratings) cannot distinguish genuine uniform performance from rater leniency or severity without reviewing verbatim context.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
