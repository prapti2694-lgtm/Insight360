import React, { useMemo, useState } from 'react';
import {
  CompetencyGapMetrics,
  DataQualityReport,
  DepartmentCalibrationMetric,
  EmployeeAnalysis,
  EvidenceObservation,
  FeedbackRecord,
} from '../types/hr';
import {
  BlindSpotMatrixChart,
  CompetencyGroupedBarChart,
  CompetencyRadarChart,
  DepartmentCalibrationChart,
  EvidenceStrengthChart,
  RatingDistributionChart,
} from '../components/Charts';
import { mean, round2, simulateWhatIfScores } from '../engine/analyticsEngine';
import { AlertTriangle, RotateCcw, SlidersHorizontal } from 'lucide-react';

interface Props {
  filteredRecords: FeedbackRecord[];
  orgCompetencyMetrics: CompetencyGapMetrics[];
  employees: EmployeeAnalysis[];
  selectedEmployee: EmployeeAnalysis | null;
  observationsMap: Record<string, EvidenceObservation[]>;
  departmentCalibration: DepartmentCalibrationMetric[];
  qualityReport: DataQualityReport;
  onSelectEmployee: (empId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const ExecutiveDashboardView: React.FC<Props> = ({
  filteredRecords,
  orgCompetencyMetrics,
  employees,
  selectedEmployee,
  observationsMap,
  departmentCalibration,
  qualityReport,
  onSelectEmployee,
  onNavigateTab,
}) => {
  const [whatIfOverrides, setWhatIfOverrides] = useState<Record<string, number>>({});

  const externalRatings = filteredRecords.filter((r) => r.reviewerType !== 'Self').map((r) => r.competencyRating);
  const avgOverallRating = externalRatings.length > 0 ? round2(mean(externalRatings)) : 0;

  const gapsWithValues = orgCompetencyMetrics
    .map((m) => m.selfVsExternalGap)
    .filter((g): g is number => g !== null)
    .map((g) => Math.abs(g));
  const avgAbsGap = gapsWithValues.length > 0 ? round2(mean(gapsWithValues)) : 0;

  const allObs = useMemo(
    () => employees.flatMap((e) => observationsMap[e.employeeId] ?? e.observations),
    [employees, observationsMap]
  );
  const supportedOrVerifiedCount = allObs.filter(
    (o) => o.isSupported || o.humanVerification.status === 'Accepted' || o.humanVerification.status === 'Edited'
  ).length;
  const evidenceCoveragePct = allObs.length > 0 ? Math.round((supportedOrVerifiedCount / allObs.length) * 100) : 0;

  const simEmp = selectedEmployee ?? employees[0] ?? null;
  const simResult = useMemo(() => {
    if (!simEmp) return null;
    return simulateWhatIfScores(simEmp.competencyMetrics, whatIfOverrides);
  }, [simEmp, whatIfOverrides]);

  if (filteredRecords.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-base font-semibold text-slate-900 mb-1">No Feedback Records Match Active Filters</p>
        <p className="text-sm text-slate-500 mb-4">
          Reset sidebar filters or load the synthetic dataset to inspect 360-degree analytics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!qualityReport.isSufficientForStrongConclusions && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Data Quality Guardrail Active (Score: {qualityReport.qualityScore}/100)</p>
            <p className="text-amber-800 text-xs mt-0.5">
              Dataset completeness or coverage is below the 70-point threshold. Strong appraisal conclusions are restricted until verified.
            </p>
          </div>
        </div>
      )}

      {/* 4 Top-Level KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Employees Assessed</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">{employees.length}</p>
          <p className="text-xs text-slate-500 mt-1">
            {filteredRecords.length} valid feedback records · {qualityReport.qualityScore}/100 data quality
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Avg Overall Performance Rating</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
            {avgOverallRating.toFixed(2)} <span className="text-sm font-normal text-slate-400">/ 5.00</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">External 360° mean across Peer, Manager & Direct Reports</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Avg Competency Gap (|Self − Ext|)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">{avgAbsGap.toFixed(2)}</p>
          <p className="text-xs text-slate-500 mt-1">Mean absolute perception gap across competencies</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Evidence Verification Coverage</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">{evidenceCoveragePct}%</p>
          <p className="text-xs text-slate-500 mt-1">
            {supportedOrVerifiedCount}/{allObs.length} observations backed by verified evidence
          </p>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Competency Performance by Reviewer Source</h2>
              <p className="text-xs text-slate-500">Comparing Self, Peer, Manager, and Direct Report averages</p>
            </div>
            <button
              onClick={() => onNavigateTab('evidence')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              Inspect Evidence Chain →
            </button>
          </div>
          <CompetencyGroupedBarChart metrics={orgCompetencyMetrics} />
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">360° Competency Radar</h2>
          <p className="text-xs text-slate-500 mb-3">Self-perception contour vs External consensus</p>
          <CompetencyRadarChart metrics={orgCompetencyMetrics} />
        </div>
      </div>

      {/* Secondary Matrix & Distribution Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Blind Spot vs Hidden Strength Matrix</h2>
          <p className="text-xs text-slate-500 mb-3">Points below diagonal indicate higher self than external ratings</p>
          <BlindSpotMatrixChart metrics={orgCompetencyMetrics} />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Evidence Strength Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Classification across {allObs.length} competency observations</p>
          <EvidenceStrengthChart strengths={allObs.map((o) => o.evidenceStrength)} />
          <div className="mt-6 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-800 mb-3">Reviewer Rating Distribution</h3>
            <RatingDistributionChart records={filteredRecords} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Department Appraisal Calibration</h2>
          <p className="text-xs text-slate-500 mb-4">Detecting potential department-level rating leniency or severity</p>
          <DepartmentCalibrationChart departments={departmentCalibration} />
          <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
            Calibration variance highlights where department averages deviate by ±0.35 pts from the organizational mean for HR review—not proof of rater bias.
          </p>
        </div>
      </div>

      {/* Competency Gap & Priority Matrix */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Competency Gap & Priority Matrix</h2>
            <p className="text-xs text-slate-500">
              Categorized into Critical, Moderate, and Strength tiers based on external score, perception gap, and evidence quality
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Competency</th>
                <th className="py-2.5 px-3 font-medium">Category</th>
                <th className="py-2.5 px-3 font-medium text-right">Ext Avg</th>
                <th className="py-2.5 px-3 font-medium text-right">Self Avg</th>
                <th className="py-2.5 px-3 font-medium text-right">Gap (S−E)</th>
                <th className="py-2.5 px-3 font-medium text-right">Agreement</th>
                <th className="py-2.5 px-3 font-medium">Classification</th>
                <th className="py-2.5 px-3 font-medium">Priority Tier</th>
                <th className="py-2.5 pl-3 font-medium">Evidence Strength</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orgCompetencyMetrics.map((m) => {
                const tierColor =
                  m.priorityTier === 'Critical'
                    ? 'text-red-700 font-semibold'
                    : m.priorityTier === 'Strength'
                      ? 'text-emerald-700 font-semibold'
                      : 'text-amber-700 font-medium';
                return (
                  <tr key={m.competencyName} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{m.competencyName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{m.competencyCategory}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {m.externalAvg?.toFixed(2) ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {m.selfAvg?.toFixed(2) ?? '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {m.selfVsExternalGap !== null
                        ? `${m.selfVsExternalGap >= 0 ? '+' : ''}${m.selfVsExternalGap.toFixed(2)}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {m.reviewerAgreement}%
                    </td>
                    <td className="py-2.5 px-3 text-slate-800">{m.classification}</td>
                    <td className={`py-2.5 px-3 ${tierColor}`}>{m.priorityTier}</td>
                    <td className="py-2.5 pl-3 text-slate-700">
                      {m.evidenceStrength} · <span className="font-mono text-slate-500">{m.confidencePct}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* What-If Performance Simulator */}
      {simEmp && simResult && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-start gap-2.5">
              <SlidersHorizontal className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  What-If Performance Simulator — {simEmp.employeeName}
                </h2>
                <p className="text-xs text-slate-500">
                  Interactive sensitivity check showing how targeted competency improvements affect overall 360° score. This is a mathematical simulation, not a prediction of future performance.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={simEmp.employeeId}
                onChange={(e) => {
                  onSelectEmployee(e.target.value);
                  setWhatIfOverrides({});
                }}
                className="text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-800"
              >
                {employees.map((emp) => (
                  <option key={emp.employeeId} value={emp.employeeId}>
                    {emp.employeeName} ({emp.employeeId})
                  </option>
                ))}
              </select>
              <button
                onClick={() => setWhatIfOverrides({})}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Sliders
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {simEmp.competencyMetrics.map((m) => {
                const currentVal = whatIfOverrides[m.competencyName] ?? m.overallScore;
                return (
                  <div key={m.competencyName} className="p-3 border border-slate-200 rounded-md bg-slate-50/50">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-2">{m.competencyName}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {currentVal.toFixed(1)} <span className="text-slate-400 font-normal">(base {m.overallScore})</span>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={0.1}
                      value={currentVal}
                      onChange={(e) =>
                        setWhatIfOverrides((prev) => ({
                          ...prev,
                          [m.competencyName]: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 border border-slate-200 rounded-md p-4 flex flex-col justify-between bg-slate-50">
              <div>
                <p className="text-xs font-medium text-slate-500">Simulated Overall 360° Score</p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {simResult.simulatedOverall.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    vs Baseline {simResult.baselineOverall.toFixed(2)}
                  </span>
                </div>
                <p
                  className={`text-xs font-mono tabular-nums mt-1 font-semibold ${
                    simResult.delta > 0
                      ? 'text-emerald-700'
                      : simResult.delta < 0
                        ? 'text-red-700'
                        : 'text-slate-600'
                  }`}
                >
                  Net Change: {simResult.delta >= 0 ? `+${simResult.delta.toFixed(2)}` : simResult.delta.toFixed(2)} pts
                </p>
              </div>
              <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
                Use this simulation to prioritize which competency gap yields the highest overall uplift in the 90-day IDP.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
